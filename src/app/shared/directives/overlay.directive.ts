import {
  ConnectedPosition,
  Overlay,
  OverlayRef,
  PositionStrategy,
  ScrollStrategy,
} from '@angular/cdk/overlay';
import {
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  signal,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { AppError } from '../../core/errors/app-error';
import { TemplatePortal } from '@angular/cdk/portal';
import { filter, fromEvent } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/**
 * Shows a template in a floating panel (dropdown, menu, popover) attached to the host element.
 * Wraps the Angular CDK Overlay and adds open/close transitions, hover mode and keyboard support.
 *
 * Usage: <button [appOverlay]="menuTpl">Open</button> <ng-template #menuTpl>...</ng-template>
 */
@Directive({
  selector: '[appOverlay]',
  // Lets a template read the state, e.g. #trigger="appOverlay" then trigger.isOpen()
  exportAs: 'appOverlay',
  // ARIA only when there is a panel: a host without one (e.g. a plain nav link) is not a button
  host: {
    '[attr.role]': 'actsAsButton() ? "button" : null',
    '[attr.tabindex]': 'actsAsButton() ? 0 : null',
    '(click)': 'onClck($event)',
    '(mouseenter)': 'onMouseEnter()',
    '(mouseleave)': 'onMouseLeave()',
    '[attr.aria-haspopup]': 'appOverlay() ? !enabledOnHover() : null',
    '[attr.aria-expanded]': 'appOverlay() ? isOpen() : null',
  },
})
export class OverlayDirective implements OnDestroy {
  private element: ElementRef<HTMLElement> = inject(ElementRef<HTMLElement>);
  private cdkOverlay = inject(Overlay);
  private vcr = inject(ViewContainerRef);
  private destroyRef = inject(DestroyRef);

  /** Template to show. Without a template, the directive does nothing. */
  public appOverlay = input<TemplateRef<unknown>>();
  public overlayWidth = input<string>('fit-content');
  public overlayHeight = input<string>('auto');
  /** Side of the host where the panel opens. `global*` positions are relative to the window. */
  public position = input<OverlayPosition>('auto');
  public scrollBehaviour = input<OverlayScrollBehaviour>('repositionAutoClose');
  /** Alignment of the panel along the chosen side (e.g. left-aligned below the host). */
  public orientation = input<OverlayOrientation>('auto');
  /** Opens on mouse hover instead of on click. Touch devices still use click. */
  public enabledOnHover = input<boolean>(false);
  /** Gap in px between the host and the panel. */
  public overlayOffset = input<number>(4);
  /** Distance from the window edges, for `global*` positions. */
  public globalOffset = input<string>();
  /** Hover delays in ms, so the panel doesn't flicker when the mouse passes by. */
  public enterDelay = input<number>(100);
  public leaveDelay = input<number>(200);
  /** CSS classes added to the panel. */
  public overlayClasses = input<string | string[]>('rounded');
  // Transition properties (Tailwind classes)
  public enableTransition = input<boolean>(true);
  public transitionClasses = input<string>('transition ease-out duration-200');
  public enterFromClass = input<string>('opacity-0 scale-95');
  public enterToClass = input<string>('opacity-100 scale-100');
  public leaveFromClass = input<string>('opacity-100 scale-100');
  public leaveToClass = input<string>('opacity-0 scale-95');
  /**
   * Tab reaches the panel right after the host, as if it came next in the page (CDK renders it at
   * the end of <body>). Use it for panels of links, like the navbar dropdowns.
   */
  public panelInTabOrder = input<boolean>(false);
  /** Max wait for the leave transition, in case `transitionend` never fires. */
  public transitionFallbackMs = input<number>(300);

  public readonly isOpen = signal<boolean>(false);

  /** A non-button host that opens a panel needs the button role and keyboard focus. */
  protected readonly actsAsButton = computed(
    () => !!this.appOverlay() && this.element.nativeElement.tagName !== 'BUTTON',
  );

  /** True from the start of the leave animation until the overlay is detached. */
  public readonly isClosing = signal<boolean>(false);

  /** Created on the first open and reused afterwards. */
  private overlayRef?: OverlayRef;
  private hoverTimer?: ReturnType<typeof setTimeout>;
  /** Classes currently on the panel, so they can be removed when `overlayClasses` changes. */
  private currentClasses: string | string[] = [];

  private get isGlobal(): boolean {
    if (
      this.position() === 'globalCenter' ||
      this.position() === 'globalStart' ||
      this.position() === 'globalEnd'
    ) {
      return true;
    }
    return false;
  }

  constructor() {
    // Apply input changes to the panel if it already exists
    effect(() => {
      const width = this.overlayWidth();
      const height = this.overlayHeight();
      this.overlayRef?.updateSize({ width, height });
    });
    effect(() => {
      this.position();
      this.orientation();
      this.overlayOffset();
      this.globalOffset();
      this.overlayRef?.updatePositionStrategy(this.getPositionStrategy());
    });
    effect(() => {
      this.scrollBehaviour();
      this.overlayRef?.updateScrollStrategy(this.getScrollStrategy());
    });
    effect(() => {
      this.overlayClasses();
      this.overlayRef?.removePanelClass(this.currentClasses);
      this.overlayRef?.addPanelClass(this.overlayClasses());
      this.currentClasses = this.overlayClasses();
    });
  }

  public ngOnDestroy(): void {
    clearTimeout(this.hoverTimer);
    this.overlayRef?.dispose();
    this.overlayRef = undefined;
  }

  protected onClck(ev: PointerEvent) {
    if (!this.appOverlay()) {
      return;
    }
    const pointerType = ev instanceof PointerEvent ? ev.pointerType : undefined;
    // In hover mode the mouse already opens it; clicks only matter for touch and keyboard
    if (this.enabledOnHover() && pointerType === 'mouse') {
      return;
    }
    this.toggleOverlay();
  }

  protected toggleOverlay() {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  public close() {
    // Ignore the call if it is already closing, so a double click does not stack two transitions
    if (!this.overlayRef || !this.isOpen() || this.isClosing()) {
      return;
    }
    if (!this.enableTransition()) {
      this.overlayRef.detach();
      return;
    }
    this.runLeaveTransition();
  }

  public open() {
    const template = this.appOverlay();
    if (!template || this.isOpen()) {
      return;
    }
    if (!this.overlayRef) {
      this.overlayRef = this.cdkOverlay.create({
        scrollStrategy: this.getScrollStrategy(),
        positionStrategy: this.getPositionStrategy(),
        minWidth: '0',
        width: this.overlayWidth(),
        maxWidth: '100%',
        minHeight: '0',
        height: this.overlayHeight(),
        maxHeight: '100%',
        panelClass: this.overlayClasses(),
      });
      this.currentClasses = this.overlayClasses();

      // Keep the panel open while the mouse is over it (hover mode)
      fromEvent(this.overlayRef.overlayElement, 'mouseenter')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.onMouseEnter());

      fromEvent(this.overlayRef.overlayElement, 'mouseleave')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.onMouseLeave());

      // Close on clicks outside the panel. Clicks on the host are ignored: they already toggle it.
      this.overlayRef
        .outsidePointerEvents()
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          filter((ev) => !this.element.nativeElement.contains(ev.target as Node)),
        )
        .subscribe(() => this.close());

      this.overlayRef
        .keydownEvents()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((ev) => {
          if (ev.key === 'Tab' && this.panelInTabOrder()) {
            this.moveTabThroughPanel(ev);
          }
          if (ev.code === 'Escape') {
            // Return focus to the host so keyboard users don't lose their place
            const focusWasInside = this.overlayRef!.overlayElement.contains(document.activeElement);
            this.close();
            if (focusWasInside) {
              this.element.nativeElement.focus();
            }
          }
        });

      this.overlayRef
        .detachments()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          this.isOpen.set(false);
          this.isClosing.set(false);
        });

      this.overlayRef
        .attachments()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          this.isOpen.set(true);
          if (this.enableTransition()) {
            this.runEnterTransition();
          }
        });
    }

    const templatePortal = new TemplatePortal(template, this.vcr);
    this.overlayRef.attach(templatePortal);
  }

  /**
   * Tab from the host enters the panel; Tab from its last item or Shift+Tab from its first one
   * closes it and goes back to the host. For the forward case focus lands on the host *before*
   * the browser's default Tab runs, so that default then moves on to the element after the host.
   */
  private moveTabThroughPanel(ev: KeyboardEvent): void {
    const host = this.element.nativeElement;
    const items = Array.from(
      this.overlayRef!.overlayElement.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (!items.length) {
      return;
    }
    const focused = document.activeElement;

    if (!ev.shiftKey && focused === host) {
      ev.preventDefault();
      items[0].focus();
    } else if (!ev.shiftKey && focused === items[items.length - 1]) {
      this.close();
      host.focus();
    } else if (ev.shiftKey && focused === items[0]) {
      ev.preventDefault();
      this.close();
      host.focus();
    }
  }

  /**
   * Returns the CSS transform-origin, so the panel grows from the side closest to the host.
   * It measures the panel's real position instead of using CDK's async `positionChanges`:
   * CDK positions the panel synchronously inside `attach()`, so the DOM is already final here.
   */
  private getTransformOrigin(): string {
    const el = this.overlayRef?.overlayElement;
    if (!el) {
      return 'center';
    }

    const overlayRect = el.getBoundingClientRect();
    const triggerRect = this.element.nativeElement.getBoundingClientRect();
    const tolerance = 1; // px, to absorb subpixel rounding

    let vertical: 'top' | 'bottom' | 'center';
    if (overlayRect.top >= triggerRect.bottom - tolerance) {
      vertical = 'top'; // the overlay ended up below the trigger
    } else if (overlayRect.bottom <= triggerRect.top + tolerance) {
      vertical = 'bottom'; // the overlay ended up above the trigger
    } else {
      vertical = 'center'; // vertically aligned (start/end position)
    }

    const distanceLeft = Math.abs(overlayRect.left - triggerRect.left);
    const distanceRight = Math.abs(overlayRect.right - triggerRect.right);
    const horizontal = distanceLeft <= distanceRight ? 'left' : 'right';

    return `${vertical} ${horizontal}`;
  }

  private runEnterTransition() {
    const el = this.overlayRef?.overlayElement;
    if (!el) {
      return;
    }

    const from = this.enterFromClass().split(' ').filter(Boolean);
    const to = this.enterToClass().split(' ').filter(Boolean);

    // Hide it right away, so the user never sees the first, possibly misplaced, render
    el.classList.add(...from);

    // On the first open the content may not have its final size yet. Wait one frame and
    // reposition, otherwise the panel visibly jumps when the transition starts.
    requestAnimationFrame(() => {
      this.overlayRef?.updatePosition();

      requestAnimationFrame(() => {
        if (!this.overlayRef) {
          return;
        }

        el.style.transformOrigin = this.getTransformOrigin();

        const base = this.transitionClasses().split(' ').filter(Boolean);
        el.classList.add(...base);
        // Reading offsetHeight forces a reflow, so the browser animates the next class change
        void el.offsetHeight;
        requestAnimationFrame(() => {
          el.classList.remove(...from);
          el.classList.add(...to);
        });
      });
    });
  }

  private runLeaveTransition() {
    const el = this.overlayRef?.overlayElement;
    if (!el) {
      this.overlayRef?.detach();
      return;
    }

    this.isClosing.set(true);

    el.style.transformOrigin = this.getTransformOrigin();

    const base = this.transitionClasses().split(' ').filter(Boolean);
    const from = this.leaveFromClass().split(' ').filter(Boolean);
    const to = this.leaveToClass().split(' ').filter(Boolean);

    // Detach when the transition ends, or after the fallback timeout, whichever comes first
    let done = false;
    const finish = () => {
      if (done) {
        return;
      }
      done = true;
      el.removeEventListener('transitionend', onEnd);
      clearTimeout(fallback);
      this.overlayRef?.detach();
    };
    const onEnd = (ev: TransitionEvent) => {
      if (ev.target === el) {
        finish();
      }
    };

    el.classList.add(...base, ...from);
    void el.offsetHeight;
    requestAnimationFrame(() => {
      el.classList.remove(...from);
      el.classList.add(...to);
    });

    el.addEventListener('transitionend', onEnd);
    const fallback = setTimeout(finish, this.transitionFallbackMs());
  }

  protected onMouseEnter() {
    if (!this.enabledOnHover() || this.isGlobal) {
      return;
    }
    this.scheduleHover(true);
  }

  protected onMouseLeave() {
    if (!this.enabledOnHover() || this.isGlobal) {
      return;
    }
    this.scheduleHover(false);
  }

  /** Opens or closes after a delay. A new call cancels the pending one. */
  private scheduleHover(shouldOpen: boolean) {
    clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(
      () => (shouldOpen ? this.open() : this.close()),
      shouldOpen ? this.enterDelay() : this.leaveDelay(),
    );
  }
  private getScrollStrategy(): ScrollStrategy {
    switch (this.scrollBehaviour()) {
      case 'blockPageScroll':
        return this.cdkOverlay.scrollStrategies.block();
      case 'close':
        return this.cdkOverlay.scrollStrategies.close();
      case 'fixed':
        return this.cdkOverlay.scrollStrategies.noop();
      case 'reposition':
        return this.cdkOverlay.scrollStrategies.reposition();
      case 'repositionAutoClose':
        return this.cdkOverlay.scrollStrategies.reposition({ autoClose: true });
    }
  }
  private getPositionStrategy(): PositionStrategy {
    switch (this.position()) {
      case 'globalCenter':
        return this.cdkOverlay.position().global().centerHorizontally().centerVertically();
      case 'globalStart':
        return this.cdkOverlay
          .position()
          .global()
          .start(this.globalOffset())
          .bottom(this.globalOffset());
      case 'globalEnd':
        return this.cdkOverlay
          .position()
          .global()
          .end(this.globalOffset())
          .bottom(this.globalOffset());
      case 'auto':
      case 'top':
      case 'bottom':
      case 'end':
      case 'start':
        return this.cdkOverlay
          .position()
          .flexibleConnectedTo(this.element)
          .withPositions(this.getConnectedPositions())
          .withFlexibleDimensions(true)
          .withPush(true);
      default:
        throw new AppError(
          `Position not implemented in the function 'getPositionStrategy': ${this.position()}`,
          'INTERNAL_ERROR',
          true,
        );
    }
  }

  /**
   * Candidate positions next to the host, in order of preference.
   * CDK uses the first one that fits in the window.
   */
  private getConnectedPositions(): ConnectedPosition[] {
    const position = this.position() as ConnectedOverlayPosition | 'auto';
    const orientation = this.orientation();
    const offset = this.overlayOffset();

    // Each side has 3 alignments, always in this order: center, start, end
    const overlayPositions: Record<ConnectedOverlayPosition, ConnectedPosition[]> = {
      bottom: [
        {
          originX: 'center',
          originY: 'bottom',
          overlayX: 'center',
          overlayY: 'top',
          offsetY: offset,
        },
        {
          originX: 'start',
          originY: 'bottom',
          overlayX: 'start',
          overlayY: 'top',
          offsetY: offset,
        },
        { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: offset },
      ],
      top: [
        {
          originX: 'center',
          originY: 'top',
          overlayX: 'center',
          overlayY: 'bottom',
          offsetY: -offset,
        },
        {
          originX: 'start',
          originY: 'top',
          overlayX: 'start',
          overlayY: 'bottom',
          offsetY: -offset,
        },
        { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -offset },
      ],
      start: [
        {
          originX: 'start',
          originY: 'center',
          overlayX: 'end',
          overlayY: 'center',
          offsetX: -offset,
        },
        { originX: 'start', originY: 'top', overlayX: 'end', overlayY: 'top', offsetX: -offset },
        {
          originX: 'start',
          originY: 'bottom',
          overlayX: 'end',
          overlayY: 'bottom',
          offsetX: -offset,
        },
      ],
      end: [
        {
          originX: 'end',
          originY: 'center',
          overlayX: 'start',
          overlayY: 'center',
          offsetX: offset,
        },
        { originX: 'end', originY: 'top', overlayX: 'start', overlayY: 'top', offsetX: offset },
        {
          originX: 'end',
          originY: 'bottom',
          overlayX: 'start',
          overlayY: 'bottom',
          offsetX: offset,
        },
      ],
    };

    let result: ConnectedPosition[];
    let orientationIndex: number;
    if (position === 'auto') {
      if (orientation === 'auto') {
        result = [
          ...overlayPositions.bottom,
          ...overlayPositions.top,
          ...overlayPositions.end,
          ...overlayPositions.start,
        ];
      } else {
        orientationIndex = this.getOrientationIndex(orientation);
        result = [
          overlayPositions.bottom[orientationIndex],
          overlayPositions.top[orientationIndex],
          overlayPositions.end[orientationIndex],
          overlayPositions.start[orientationIndex],
        ];
      }
    } else {
      if (orientation === 'auto') {
        result = overlayPositions[position];
      } else {
        orientationIndex = this.getOrientationIndex(orientation);
        result = [overlayPositions[position][orientationIndex]];
      }
    }
    return result;
  }

  /** Index of the orientation inside each side's list in `overlayPositions`. */
  private getOrientationIndex(orientation: Exclude<OverlayOrientation, 'auto'>): number {
    switch (orientation) {
      case 'center':
        return 0;
      case 'start':
        return 1;
      case 'end':
        return 2;
    }
  }
}

export type OverlayPosition =
  'auto' | 'top' | 'bottom' | 'start' | 'end' | 'globalCenter' | 'globalStart' | 'globalEnd';

type ConnectedOverlayPosition = 'top' | 'bottom' | 'start' | 'end';

export type OverlayOrientation = 'auto' | 'start' | 'end' | 'center';

export type OverlayScrollBehaviour =
  'reposition' | 'close' | 'blockPageScroll' | 'fixed' | 'repositionAutoClose';
