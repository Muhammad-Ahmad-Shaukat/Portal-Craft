// Customer requests screen (app/routes/app.requests.tsx)
export const requests = {
  title: "Customer requests",
  subtitle: "Returns, exchanges and questions sent from your customers' account pages",
  deletionBanner: "Account deletion requests waiting: {count}",
  deletionReview: "Review",
  status: {
    open: "New",
    in_progress: "In progress",
    resolved: "Done",
    all: "All",
  },
  statusLabel: "Status",
  markedAs: "Marked as {status}",
  kind: {
    return: "Return",
    exchange: "Exchange",
    support: "Help",
  },
  /** Subject of the reply email the merchant sends to the customer */
  emailSubject: {
    return: "Re: your return request",
    exchange: "Re: your exchange request",
    support: "Re: your help request",
    other: "Re: your request",
  },
  empty: {
    heading: "Nothing here",
    caughtUp: "You're all caught up! New requests from the Returns & support page will appear here.",
    noneInList: "No requests in this list.",
  },
  customer: "Customer",
  order: "· Order {name}",
  replyByEmail: "Reply by email",
  changes: {
    title: "Recent self-service order changes",
    cancelled: "❌ Cancelled",
    addressChanged: "📍 Changed address on",
    order: "order",
  },
} as const;
