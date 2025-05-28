export type ITCustomerForm = {
  cusIdMembersoft: string;
  cusTypeNo?: string;
  cusPriceNo?: string;
  titleName: string;
  firstName: string;
  lastName: string;
  address: string;
  address2: string;
  phone: string;
  lineId?: string;
  facebook?: string;
  username: string;
  password: string;
  confirmPassword?: string;
  email?: string;
  businessLicense: string;
  storefrontPhoto: string;
  confirm?: string;
  storeName?: string;
  reference?: string;
  coin?: number;
  coinUpdate?: Date;
};
export type ITCustomer = {
  id: number;
  cusId: string;
  createAt?: Date;
  updateAt?: Date;
} & ITCustomerForm;
export type ITCustomerSearchForm = {
  cusIdMembersoft?: string;
  name?: string;
  storeName?: string;
  cusTypeNo?: string;
  cusPriceNo?: string;
  email?: string;
  address?: string;
};
