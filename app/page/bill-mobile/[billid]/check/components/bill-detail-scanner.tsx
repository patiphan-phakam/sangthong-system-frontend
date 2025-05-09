import {
  Button,
  Card,
  FormInstance,
  InputRef,
  message,
  Select,
  Spin,
  Tag,
  Image,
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
  image?: string;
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
        setSearch(undefined);
        formSearch.setFieldValue("billDetailId", "");
        inputRef.current?.focus();
        await playAudio(
          `${dataUpdate.proNum} ${dataUpdate.proUnit}`,
          useAxiosAuth
        );
        message.success("อัพเดทข้อมูลสำเร็จ");
      }
    } catch (err) {
      setSearch(undefined);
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
                <div className=" w-1/12 mr-2 flex items-center justify-center ">
                  <Image
                    width={"50px"}
                    height={"50px"}
                    src={
                      detail.image
                        ? `http://sangthongsaraburi.com/images/products/${detail.image}`
                        : `error`
                    }
                    fallback="data:image/png;base64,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"
                  />
                </div>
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
