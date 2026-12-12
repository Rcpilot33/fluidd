import type { GlobalPrTouchSurface } from '@/util/prtouch-global-offsets'
import type { M191Setting } from '@/util/m191-settings'
export type { M191Setting } from '@/util/m191-settings'
export type { GlobalPrTouchSurface } from '@/util/prtouch-global-offsets'

export interface ConsoleState {
  consoleCommand: string;
  consoleSearch: string;
  console: Readonly<ConsoleEntry>[]; // console stream
  gcodeHelp: Readonly<Moonraker.KlippyApis.GcodeHelpResponse>; // known commands
  consoleEntryCount: number; // give each console entry a unique id.
  commandHistory: string[];
  autoScroll: boolean;
  lastCleared: number;
  promptDialog: PromptDialog;
  globalTouchOffsetsDialog: GlobalTouchOffsetsDialog;
  globalPrTouchOffsetsDialog: GlobalPrTouchOffsetsDialog;
  pendingGlobalPrTouchOffsets: Omit<GlobalPrTouchOffsetsDialog, 'open'> | null;
  materialZOffsetsDialog: MaterialZOffsetsDialog;
  m191SettingsDialog: M191SettingsDialog;
  consoleFilters: ConsoleFilter[];
  consoleFiltersRegexp: RegExp[];
}

export interface ConsoleEntry {
  id: number;
  message: string;
  time?: number;
  type: 'command' | 'response' | 'action';
}

export interface ConsoleLogEntry {
  id: number;
  message: string;
}

export type ConsoleFilterType = 'contains' | 'starts-with' | 'expression'

export interface ConsoleFilter {
  id: string;
  name: string;
  type: ConsoleFilterType;
  value: string;
  enabled: boolean;
}

export interface PromptDialog {
  open: boolean;
  title?: string;
  items: PromptDialogItem[];
  pendingItems: PromptDialogItem[] | null;
  footerButtons: PromptDialogButton[];
}

export type PromptDialogItem = PromptDialogItemText | PromptDialogItemButtonGroup | PromptDialogItemButton

export interface PromptDialogItemText {
  type: 'text';
  id: number;
  text: string;
}

export interface PromptDialogItemButtonGroup {
  type: 'button_group';
  id: number;
  buttons: PromptDialogButton[];
}

export interface PromptDialogItemButton extends PromptDialogButton {
  type: 'button';
}

export interface GlobalTouchOffsetModel {
  index: number;
  name: string;
  value: number;
}

export interface GlobalPrTouchOffsetsDialog {
  open: boolean;
  selectedIndex: number;
  increment: number;
  surfaces: GlobalPrTouchSurface[];
}

export interface GlobalTouchOffsetsDialog {
  open: boolean;
  mode: 'touch' | 'scan';
  models: GlobalTouchOffsetModel[];
}

export interface MaterialZOffset {
  index: number;
  name: string;
  value: number;
}

export interface MaterialZOffsetsDialog {
  open: boolean;
  materials: MaterialZOffset[];
}

export interface M191SettingsDialog {
  open: boolean;
  settings: M191Setting[];
}

export interface PromptDialogButton {
  id: number;
  text: string;
  command?: string;
  color?: string;
}
