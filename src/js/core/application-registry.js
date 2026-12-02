import { mountSystemDiagnostics } from '../../../apps/system-diagnostics/system-diagnostics.js';
import { mountTaskManager } from '../../../apps/task-manager/task-manager.js';
import { mountMediaPlayer } from "../../../apps/media-player/player.js";
import { mountMines, mountSolitaire } from "../../../apps/games/games.js";
import { mountTerminal } from "../../../apps/terminal/terminal.js";
import { mountPaint } from "../../../apps/paint/paint.js";
import { mountNotepad } from "../../../apps/notepad/notepad.js";
import { mountCalculator } from "../../../apps/calculator/calculator.js";
import { mountSettings } from "../../../apps/settings/settings.js";
import { mountExplorer } from "../../../apps/explorer/explorer.js";
import { createApplicationCatalog } from './application-catalog.js';
const registry = createApplicationCatalog([
    {id: 'system-diagnostics', title: 'Diagnóstico del sistema', mount: mountSystemDiagnostics, aliases: ['msinfo32']},
    {id: 'task-manager', title: 'Administrador de tareas', mount: mountTaskManager, aliases: ['taskmgr']},
    {id: 'media', title: 'Reproductor multimedia', mount: mountMediaPlayer, aliases: ['media']},
    {id: 'mines', title: 'Buscaminas', mount: mountMines, aliases: ['mines']},
    {id: 'solitaire', title: 'Solitario', mount: mountSolitaire, aliases: ['solitaire']},
    {id: 'paint', title: 'Paint', mount: mountPaint, aliases: ['mspaint']},
    {id: 'computer', title: 'Mi PC', mount: content => mountExplorer('computer', content), aliases: ['explorer']},
    {id: 'documents', title: 'Mis documentos', mount: content => mountExplorer('documents', content), aliases: [], address: 'C:\\Mis documentos'},
    {id: 'recycle-bin', title: 'Papelera de reciclaje', mount: content => mountExplorer('recycle-bin', content), aliases: [], address: 'Papelera'},
    {id: 'notepad', title: 'Bloc de notas', mount: mountNotepad, aliases: ['notepad']},
    {id: 'calculator', title: 'Calculadora', mount: mountCalculator, aliases: ['calc']},
    {id: 'terminal', title: 'Simbolo del sistema', mount: mountTerminal, aliases: ['cmd']},
    {id: 'settings', title: 'Panel de control', mount: mountSettings, aliases: ['control']},
]);
export const getApplication = registry.get;
export const listApplications = registry.list;
export const resolveApplicationCommand = registry.resolve;
