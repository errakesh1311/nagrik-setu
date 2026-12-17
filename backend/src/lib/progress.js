// Work steps for an order after it is placed. The team sets them in /admin, the customer sees them in My Orders.
const STEPS = {
  received: 'Order received',
  in_review: 'Checking your details',
  waiting: 'Waiting for you',
  processing: 'Work in progress',
  ready: 'Ready',
  completed: 'Completed'
};
const isStep = k => Object.prototype.hasOwnProperty.call(STEPS, k);
module.exports = { STEPS, isStep };
