export type K2Fan = 'model' | 'case' | 'side'

export interface K2Profile {
  key: string;
  brand: string;
  material: string;
  name: string;
  min_temp: number;
  max_temp: number;
  pressure: number;
}

export interface K2Catalog {
  profiles: K2Profile[];
  colors: string[];
}

export type K2FilamentAction =
  | { action: 'feed' | 'retract'; revision?: string }
  | { action: 'scan'; revision: string }
  | { action: 'clear'; revision: string }
  | { action: 'edit'; revision: string; profile: string; color: string }

export interface K2Slot {
  box_id: number;
  slot_id: number;
  external: boolean;
  label: string;
  material: string;
  name: string;
  color: string;
  occupied: boolean;
  percent: number | null;
  humidity: number | null;
  // Older bridges only report spool details and support feed/retract.
  source?: 'manual' | 'rfid' | null;
  has_color?: boolean;
  can_clear?: boolean;
  revision?: string;
  brand?: string;
  min_temp?: number | null;
  max_temp?: number | null;
  pressure?: number | null;
}

export interface K2DeviceStatus {
  connected: boolean;
  fans: Record<K2Fan, number | null>;
  slots: K2Slot[];
  can_feed: boolean;
  can_scan?: boolean;
  pending: boolean;
  feed_state: number | null;
  auto_refill: boolean | null;
}

export interface K2DeviceState {
  status: K2DeviceStatus;
  receivedAt: number;
}
