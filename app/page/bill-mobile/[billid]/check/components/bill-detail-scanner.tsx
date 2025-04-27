import {
  Button,
  Card,
  FormInstance,
  InputRef,
  message,
  Select,
  Spin,
  Tag,
} from "antd";
import { RefObject, useEffect, useState } from "react";
import BillCheckServices from "../services/bill-check.service";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { formatNumberWithCommas } from "@/utils";
import {
  TBillDetailFormData,
  TdataBillCheckDetail,
  TUnit,
} from "../common/bill-check";
import { DefaultOptionType } from "antd/es/select";
import BillServices from "../../../services/bill.service";
import { playAudio } from "../../playVoice";

export type ExtendedDataBillCheckDetail = TdataBillCheckDetail & {
  shelfId?: string;
  stock?: number;
  countStock?: number;
  totalPrice?: number;
  proUuid?: string;
};

type Props = {
  listDataScanner: TdataBillCheckDetail[];
  billId: string;
  setListDataScanner: (value: any) => void;
  formSearch: FormInstance;
  inputRef: RefObject<InputRef>;
  setSearch: (value: string | undefined) => void;
};
export const PageScanner: React.FC<Props> = ({
  listDataScanner,
  billId,
  setListDataScanner,
  formSearch,
  inputRef,
  setSearch,
}) => {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const billCheckServices = BillCheckServices(useAxiosAuth);
  const [optionUnit, setOptionUnit] = useState<
    { value: number; label: string }[]
  >([]);
  const [statusSelect, setStatusSelect] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (statusSelect) {
      setStatusSelect(false);
    }
  }, [statusSelect]);

  const decrement = (index: number) => {
    const data = listDataScanner;
    data[index] = {
      ...data[index],
      proNum: Number(
        data[index].proNum !== 0 ? Number(data[index].proNum) - 1 : 0
      ),
    };
    setListDataScanner(data);
  };

  const increment = (index: number) => {
    const data = listDataScanner;
    data[index] = {
      ...data[index],
      proNum: Number(Number(data[index].proNum) + 1),
    };
    setListDataScanner(data);
  };

  function changeUnitProduct(index: number, option?: DefaultOptionType): void {
    const data = listDataScanner;
    data[index] = {
      ...data[index],
      proUnit: option?.label ? String(option.label) : "",
    };
    setListDataScanner(data);
  }

  const getOption = async (proId: string) => {
    const units = await billServices.findProductUnit(proId);
    setOptionUnit(
      units.map((item) => ({ label: item.unitName, value: item.id }))
    );
    setStatusSelect(true);
  };

  async function onConfirmBillDetail(indexRow: number): Promise<void> {
    const dataUpdate = listDataScanner[indexRow];
    setLoading(true);
    try {
      if (dataUpdate.bcdId) {
        await billCheckServices.updateScanner(
          billId,
          dataUpdate.bcdId,
          dataUpdate
        );
        setListDataScanner(
          listDataScanner.filter(
            (item: ExtendedDataBillCheckDetail) =>
              item.bcdId !== dataUpdate.bcdId
          )
        );
        setSearch(undefined)
        formSearch.setFieldValue("billDetailId", "");
        inputRef.current?.focus();
        message.success("อัพเดทข้อมูลสำเร็จ");
      }
    } catch (err) {
      setSearch(undefined)
      formSearch.setFieldValue("billDetailId", "");
      inputRef.current?.focus();
      console.log(err);
    }
    setLoading(false);
  }
  return (
    <div>
      {listDataScanner.map(
        (detail: ExtendedDataBillCheckDetail, indexRow: number) => (
          <Card
            styles={{ body: { padding: 5 } }}
            key={indexRow}
            style={{
              backgroundColor: detail.status === "COMPLETE" ? "#A7D477" : "",
            }}
          >
            <div className="  w-full">
              <div className="flex ">
                <div className=" w-1/12 mr-2 flex items-center justify-center "></div>
                <div className="w-11/12 text-xs">
                  <div className="mb-2 font-bold text-md underline">
                    {`${detail.proNo}: ${detail.proName}`}{" "}
                  </div>
                  <div className=" w-full flex ">
                    <div className=" md:w-1/2">
                      <Tag>{` ${detail.shelfId ? detail.shelfId : ""}`}</Tag>
                      <Tag>{`stock : ${
                        detail.stock ? formatNumberWithCommas(detail.stock) : 0
                      }`}</Tag>
                    </div>
                    <div className="md:w-1/2">
                      <Tag color="#f10f68 ">
                        {
                          <div className="font-bold">
                            {`จำนวน ${detail.proNum ?? ""} ${
                              detail.proUnit ?? ""
                            }`}
                          </div>
                        }
                      </Tag>
                      <Tag color="#f1870f">
                        {
                          <div className=" font-bold">
                            {`  ${
                              detail.proPrice
                                ? formatNumberWithCommas(+detail.proPrice)
                                : 0
                            } บาท /${detail.proUnit}`}
                          </div>
                        }
                      </Tag>
                      <Tag color="#108ee9">
                        {
                          <div className="  font-bold">
                            {`${
                              detail.proPriceTotal
                                ? formatNumberWithCommas(+detail.proPriceTotal)
                                : 0
                            } บาท`}
                          </div>
                        }
                      </Tag>
                    </div>
                  </div>
                  <div className="  w-full flex ">
                    {detail?.countStock !== undefined && (
                      <div className=" md:w-1/2">
                        {detail.countStock === 0 && (
                          <Tag className="m-1 font-bold">-</Tag>
                        )}
                        {Number(detail.countStock) < 0 && (
                          <Tag className="m-1 font-bold" color="#f50">
                            ขาด :{(-Number(detail.countStock)).toFixed(2)}
                          </Tag>
                        )}
                        {Number(detail.countStock) > 0 && (
                          <Tag className="m-1 font-bold" color="#108ee9">
                            เกิน :{Number(detail.countStock).toFixed(2)}
                          </Tag>
                        )}
                      </div>
                    )}
                    <div className=" md:w-1/2"></div>
                    <div className="md:w-1/2 flex">
                      <div className=" grid grid-cols-3 ">
                        <Button
                          onClick={() => decrement(indexRow)}
                          type="primary"
                          danger
                          ghost
                        >
                          -
                        </Button>
                        <div className="flex justify-center items-center ">
                          {detail.proNum}
                        </div>
                        <Button
                          onClick={() => increment(indexRow)}
                          type="primary"
                          ghost
                        >
                          +
                        </Button>
                      </div>

                      <div className="flex  space-x-1">
                        <Select
                          loading={statusSelect}
                          placeholder={"Select Unit"}
                          value={detail.proUnit}
                          onChange={(value: string, option) =>
                            changeUnitProduct(indexRow, option)
                          }
                          onClick={() => getOption(detail.proId)}
                          options={optionUnit}
                        />
                        <Spin spinning={loading}>
                          <Button
                            type="primary"
                            onClick={() => onConfirmBillDetail(indexRow)}
                          >{`ยืนยัน`}</Button>
                        </Spin>
                      </div>
                    </div>
                    <div className=" flex justify-end mr-1"></div>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )
      )}
    </div>
  );
};
