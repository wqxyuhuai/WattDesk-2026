export function createSerialQueue() {
  let tail = Promise.resolve();

  return Object.freeze({
    enqueue(operation) {
      const next = tail.then(operation, operation);
      tail = next.catch(() => {});
      return next;
    },
    idle() {
      return tail;
    },
  });
}
