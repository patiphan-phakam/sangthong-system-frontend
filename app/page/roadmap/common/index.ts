export type ITTransportForm = {
  customerId: string;
  customerName: string;
};
export type ITTransport = {
  id: number;
} & ITTransportForm;
