declare namespace Moonraker {
  export interface Methods {
    'server.k2_device.status': {
      params: undefined,
      result: import('../store/k2Device/types').K2DeviceStatus
    },
    'server.k2_device.fan': {
      params: {
        fan: import('../store/k2Device/types').K2Fan,
        speed: number
      },
      result: { sent: boolean }
    },
    'server.k2_device.filament': {
      params: {
        box_id: number,
        slot_id: number,
        action: 'feed' | 'retract'
      },
      result: { sent: boolean }
    }
  }

  export interface Notifications {
    notify_k2_device_status_changed: [import('../store/k2Device/types').K2DeviceStatus]
  }
}
