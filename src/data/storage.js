// Asks the browser not to clear Owllet's data when the device runs low on space.
export async function keepStorage() {
  if (!navigator.storage?.persist) return 'unsupported'
  return (await navigator.storage.persisted()) || (await navigator.storage.persist()) ? 'granted' : 'denied'
}

export async function storageStatus() {
  if (!navigator.storage?.persisted) return 'unsupported'
  return (await navigator.storage.persisted()) ? 'granted' : 'denied'
}
