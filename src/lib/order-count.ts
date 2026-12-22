export const pendingOrdersChangedEvent = "pending-orders-changed";

export function notifyPendingOrdersChanged() {
  window.dispatchEvent(new Event(pendingOrdersChangedEvent));
}
