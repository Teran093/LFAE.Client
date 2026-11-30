import { TicketPriority, TicketStatus, TicketType } from '../../../core/models/ticket';

/** Languages of the ticket tracker's interface. Ticket content stays as people write it. */
export const TICKET_LANGS = ['en', 'es', 'pt'] as const;
export type TicketLang = (typeof TICKET_LANGS)[number];

/** Each language's own name, shown in the language picker. */
export const TICKET_LANG_NAMES: Record<TicketLang, string> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
};

/** Locale used to format dates in each language. */
export const TICKET_LOCALES: Record<TicketLang, string> = { en: 'en-GB', es: 'es-ES', pt: 'pt-PT' };

/** Every text of the tracker's interface. */
export interface TicketStrings {
  title: string;
  intro: string;
  home: string;
  yourName: string;
  chooseName: string;
  team: string;
  newTicket: string;
  devMode: string;
  retry: string;
  loading: string;
  errorLoad: string;
  errorSave: string;
  summary: string;
  openBugs: string;
  openFeatures: string;
  urgent: string;
  doneThisWeek: string;
  filters: string;
  search: string;
  searchPlaceholder: string;
  type: string;
  priority: string;
  status: string;
  assignee: string;
  reporter: string;
  allTypes: string;
  allPriorities: string;
  allStatuses: string;
  everyone: string;
  unassigned: string;
  notSet: string;
  view: string;
  board: string;
  list: string;
  showing: (shown: number, total: number) => string;
  clearFilters: string;
  theme: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  language: string;
  exportCsv: string;
  clearSamples: string;
  confirmClearSamples: string;
  keepThem: string;
  noMatch: string;
  types: Record<TicketType, string>;
  priorities: Record<TicketPriority, string>;
  statuses: Record<TicketStatus, string>;
  boardHint: string;
  noTickets: string;
  commentCount: (count: number) => string;
  updated: string;
  ticketNumber: (n: number) => string;
  close: string;
  titleRequired: string;
  titleMissing: string;
  description: string;
  createdUpdated: (created: string, updated: string) => string;
  comments: (count: number) => string;
  noComments: string;
  addCommentLabel: string;
  addComment: string;
  nameToComment: string;
  someone: string;
  saveChanges: string;
  createTicket: string;
  cancel: string;
  delete: string;
  confirmDelete: string;
  keepIt: string;
  teamTitle: string;
  teamHelp: string;
  memberName: (n: number) => string;
  remove: string;
  addMember: string;
  saveTeam: string;
  csv: {
    number: string;
    title: string;
    created: string;
    comments: string;
  };
}

// TODO: i18n — move to the site's i18n system once it exists
export const TICKET_STRINGS: Record<TicketLang, TicketStrings> = {
  en: {
    title: 'Tickets',
    intro: 'Feature requests, bugs and fixes for the team, in one place.',
    home: 'Life For All Europe home page',
    yourName: 'Your name',
    chooseName: 'Choose your name',
    team: 'Team',
    newTicket: 'New ticket',
    devMode:
      "Development mode: the Worker isn't running, so tickets are saved in this browser only.",
    retry: 'Try again',
    loading: 'Loading tickets…',
    errorLoad: 'Could not load the tickets. Check your connection and try again.',
    errorSave: 'Your change was not saved. Please try again.',
    summary: 'Summary',
    openBugs: 'Open bugs',
    openFeatures: 'Open features',
    urgent: 'Urgent items',
    doneThisWeek: 'Done this week',
    filters: 'Filters',
    search: 'Search',
    searchPlaceholder: 'Title or description…',
    type: 'Type',
    priority: 'Priority',
    status: 'Status',
    assignee: 'Assignee',
    reporter: 'Reporter',
    allTypes: 'All types',
    allPriorities: 'All priorities',
    allStatuses: 'All statuses',
    everyone: 'Everyone',
    unassigned: 'Unassigned',
    notSet: 'Not set',
    view: 'View',
    board: 'Board',
    list: 'List',
    showing: (shown, total) => `Showing ${shown} of ${total}`,
    clearFilters: 'Clear filters',
    theme: 'Theme',
    themeSystem: 'System theme',
    themeLight: 'Light theme',
    themeDark: 'Dark theme',
    language: 'Language',
    exportCsv: 'Export CSV',
    clearSamples: 'Clear sample tickets',
    confirmClearSamples: 'Yes, remove sample tickets',
    keepThem: 'Keep them',
    noMatch: 'No tickets match these filters.',
    types: { Feature: 'Feature', Bug: 'Bug', Fix: 'Fix', Other: 'Other' },
    priorities: { Low: 'Low', Medium: 'Medium', High: 'High', Urgent: 'Urgent' },
    statuses: {
      Open: 'Open',
      'In progress': 'In progress',
      'In review': 'In review',
      Done: 'Done',
    },
    boardHint:
      'Drag a card to another column to change its status, or open it to edit every field.',
    noTickets: 'No tickets',
    commentCount: (n) => (n === 1 ? '1 comment' : `${n} comments`),
    updated: 'Updated',
    ticketNumber: (n) => `Ticket #${n}`,
    close: 'Close',
    titleRequired: 'Title (required)',
    titleMissing: 'Write a short title.',
    description: 'Description',
    createdUpdated: (c, u) => `Created ${c} · Updated ${u}`,
    comments: (n) => `Comments (${n})`,
    noComments: 'No comments yet.',
    addCommentLabel: 'Add a comment',
    addComment: 'Add comment',
    nameToComment: 'Choose your name to comment.',
    someone: 'Someone',
    saveChanges: 'Save changes',
    createTicket: 'Create ticket',
    cancel: 'Cancel',
    delete: 'Delete',
    confirmDelete: 'Yes, delete it',
    keepIt: 'Keep it',
    teamTitle: 'Team members',
    teamHelp:
      'Renaming someone also updates their tickets and comments. Removing someone keeps their name on old tickets.',
    memberName: (n) => `Name ${n}`,
    remove: 'Remove',
    addMember: 'Add a member',
    saveTeam: 'Save team',
    csv: { number: 'Number', title: 'Title', created: 'Created', comments: 'Comments' },
  },
  es: {
    title: 'Tickets',
    intro: 'Solicitudes de funcionalidades, errores y correcciones del equipo, en un solo lugar.',
    home: 'Página de inicio de Life For All Europe',
    yourName: 'Tu nombre',
    chooseName: 'Elige tu nombre',
    team: 'Equipo',
    newTicket: 'Nuevo ticket',
    devMode:
      'Modo de desarrollo: el Worker no se está ejecutando, así que los tickets se guardan solo en este navegador.',
    retry: 'Reintentar',
    loading: 'Cargando tickets…',
    errorLoad: 'No se pudieron cargar los tickets. Comprueba tu conexión e inténtalo de nuevo.',
    errorSave: 'Tu cambio no se guardó. Inténtalo de nuevo.',
    summary: 'Resumen',
    openBugs: 'Errores abiertos',
    openFeatures: 'Funcionalidades abiertas',
    urgent: 'Urgentes',
    doneThisWeek: 'Hechos esta semana',
    filters: 'Filtros',
    search: 'Buscar',
    searchPlaceholder: 'Título o descripción…',
    type: 'Tipo',
    priority: 'Prioridad',
    status: 'Estado',
    assignee: 'Responsable',
    reporter: 'Creado por',
    allTypes: 'Todos los tipos',
    allPriorities: 'Todas las prioridades',
    allStatuses: 'Todos los estados',
    everyone: 'Todos',
    unassigned: 'Sin asignar',
    notSet: 'Sin indicar',
    view: 'Vista',
    board: 'Tablero',
    list: 'Lista',
    showing: (shown, total) => `Mostrando ${shown} de ${total}`,
    clearFilters: 'Limpiar filtros',
    theme: 'Tema',
    themeSystem: 'Tema del sistema',
    themeLight: 'Tema claro',
    themeDark: 'Tema oscuro',
    language: 'Idioma',
    exportCsv: 'Exportar CSV',
    clearSamples: 'Borrar tickets de ejemplo',
    confirmClearSamples: 'Sí, borrar los tickets de ejemplo',
    keepThem: 'Mantenerlos',
    noMatch: 'Ningún ticket coincide con estos filtros.',
    types: { Feature: 'Funcionalidad', Bug: 'Error', Fix: 'Corrección', Other: 'Otro' },
    priorities: { Low: 'Baja', Medium: 'Media', High: 'Alta', Urgent: 'Urgente' },
    statuses: {
      Open: 'Abierto',
      'In progress': 'En curso',
      'In review': 'En revisión',
      Done: 'Hecho',
    },
    boardHint:
      'Arrastra una tarjeta a otra columna para cambiar su estado, o ábrela para editar todos los campos.',
    noTickets: 'Sin tickets',
    commentCount: (n) => (n === 1 ? '1 comentario' : `${n} comentarios`),
    updated: 'Actualizado',
    ticketNumber: (n) => `Ticket n.º ${n}`,
    close: 'Cerrar',
    titleRequired: 'Título (obligatorio)',
    titleMissing: 'Escribe un título corto.',
    description: 'Descripción',
    createdUpdated: (c, u) => `Creado ${c} · Actualizado ${u}`,
    comments: (n) => `Comentarios (${n})`,
    noComments: 'Aún no hay comentarios.',
    addCommentLabel: 'Añadir un comentario',
    addComment: 'Añadir comentario',
    nameToComment: 'Elige tu nombre para comentar.',
    someone: 'Alguien',
    saveChanges: 'Guardar cambios',
    createTicket: 'Crear ticket',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    confirmDelete: 'Sí, eliminarlo',
    keepIt: 'Mantenerlo',
    teamTitle: 'Miembros del equipo',
    teamHelp:
      'Cambiar el nombre de alguien también actualiza sus tickets y comentarios. Quitar a alguien mantiene su nombre en los tickets antiguos.',
    memberName: (n) => `Nombre ${n}`,
    remove: 'Quitar',
    addMember: 'Añadir un miembro',
    saveTeam: 'Guardar equipo',
    csv: { number: 'Número', title: 'Título', created: 'Creado', comments: 'Comentarios' },
  },
  pt: {
    title: 'Tickets',
    intro: 'Pedidos de funcionalidades, erros e correções da equipa, num só lugar.',
    home: 'Página inicial da Life For All Europe',
    yourName: 'O teu nome',
    chooseName: 'Escolhe o teu nome',
    team: 'Equipa',
    newTicket: 'Novo ticket',
    devMode:
      'Modo de desenvolvimento: o Worker não está a correr, por isso os tickets são guardados apenas neste navegador.',
    retry: 'Tentar novamente',
    loading: 'A carregar tickets…',
    errorLoad: 'Não foi possível carregar os tickets. Verifica a ligação e tenta novamente.',
    errorSave: 'A alteração não foi guardada. Tenta novamente.',
    summary: 'Resumo',
    openBugs: 'Erros em aberto',
    openFeatures: 'Funcionalidades em aberto',
    urgent: 'Urgentes',
    doneThisWeek: 'Concluídos esta semana',
    filters: 'Filtros',
    search: 'Pesquisar',
    searchPlaceholder: 'Título ou descrição…',
    type: 'Tipo',
    priority: 'Prioridade',
    status: 'Estado',
    assignee: 'Responsável',
    reporter: 'Criado por',
    allTypes: 'Todos os tipos',
    allPriorities: 'Todas as prioridades',
    allStatuses: 'Todos os estados',
    everyone: 'Todos',
    unassigned: 'Sem responsável',
    notSet: 'Não indicado',
    view: 'Vista',
    board: 'Quadro',
    list: 'Lista',
    showing: (shown, total) => `A mostrar ${shown} de ${total}`,
    clearFilters: 'Limpar filtros',
    theme: 'Tema',
    themeSystem: 'Tema do sistema',
    themeLight: 'Tema claro',
    themeDark: 'Tema escuro',
    language: 'Idioma',
    exportCsv: 'Exportar CSV',
    clearSamples: 'Apagar tickets de exemplo',
    confirmClearSamples: 'Sim, apagar os tickets de exemplo',
    keepThem: 'Manter',
    noMatch: 'Nenhum ticket corresponde a estes filtros.',
    types: { Feature: 'Funcionalidade', Bug: 'Erro', Fix: 'Correção', Other: 'Outro' },
    priorities: { Low: 'Baixa', Medium: 'Média', High: 'Alta', Urgent: 'Urgente' },
    statuses: {
      Open: 'Aberto',
      'In progress': 'Em curso',
      'In review': 'Em revisão',
      Done: 'Concluído',
    },
    boardHint:
      'Arrasta um cartão para outra coluna para mudar o estado, ou abre-o para editar todos os campos.',
    noTickets: 'Sem tickets',
    commentCount: (n) => (n === 1 ? '1 comentário' : `${n} comentários`),
    updated: 'Atualizado',
    ticketNumber: (n) => `Ticket n.º ${n}`,
    close: 'Fechar',
    titleRequired: 'Título (obrigatório)',
    titleMissing: 'Escreve um título curto.',
    description: 'Descrição',
    createdUpdated: (c, u) => `Criado ${c} · Atualizado ${u}`,
    comments: (n) => `Comentários (${n})`,
    noComments: 'Ainda não há comentários.',
    addCommentLabel: 'Adicionar um comentário',
    addComment: 'Adicionar comentário',
    nameToComment: 'Escolhe o teu nome para comentar.',
    someone: 'Alguém',
    saveChanges: 'Guardar alterações',
    createTicket: 'Criar ticket',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    confirmDelete: 'Sim, eliminar',
    keepIt: 'Manter',
    teamTitle: 'Membros da equipa',
    teamHelp:
      'Mudar o nome de alguém também atualiza os seus tickets e comentários. Remover alguém mantém o nome nos tickets antigos.',
    memberName: (n) => `Nome ${n}`,
    remove: 'Remover',
    addMember: 'Adicionar um membro',
    saveTeam: 'Guardar equipa',
    csv: { number: 'Número', title: 'Título', created: 'Criado', comments: 'Comentários' },
  },
};
