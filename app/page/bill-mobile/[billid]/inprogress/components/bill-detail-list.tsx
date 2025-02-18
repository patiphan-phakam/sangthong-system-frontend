import {
  Button,
  Space,
  Table,
  TablePaginationConfig,
  TableProps,
  Image,
  Pagination,
  Card,
  Tag,
  Select,
  InputNumber,
} from "antd";
import React, { useEffect, useState } from "react";

import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";
import { DefaultOptionType } from "antd/es/select";
import {
  TBillDetailFormData,
  TmanagementDataBillCheck,
  TUnit,
} from "../common/bill-check";
import { formatNumberWithCommas } from "@/utils";

type Props = {
  managementData: TmanagementDataBillCheck;
  onChangePagination: (pagination: TablePaginationConfig) => void;
  setBillDetailValues: (value: any) => void;
  billDetailValues: TBillDetailFormData[];
  onConfirmBillDetail: (indexRow: number) => void;
};
export const BillDetailList: React.FC<Props> = ({
  managementData,
  onChangePagination,
  setBillDetailValues,
  billDetailValues,
  onConfirmBillDetail,
}) => {
  useEffect(() => {
    const data = billDetailValues;
    managementData.dataBillDetail.map((detail, indexRow) => {
      let dataRow = data[indexRow];
      const selectedUnit: TUnit = detail.units.find(
        (unit: TUnit) => unit.unitName === dataRow.proUnit
      );
      let countStock = 0;
      if (detail.billDetail?.proUnit === dataRow.proUnit) {
        // console.log(detail.billDetail?.proNum,dataRow.proNum );

        countStock =
          Number(dataRow.proNum ? dataRow.proNum : 0) -
          Number(detail.billDetail?.proNum);
      } else {
        const mianUnit: TUnit = detail.units.find(
          (unit: TUnit) => unit.unitName === detail.billDetail?.proUnit
        );

        const selectNum =
          (Number(dataRow.proNum) * selectedUnit?.unitNum
            ? selectedUnit.unitNum
            : 0) / mianUnit?.unitNum
            ? mianUnit.unitNum
            : 0;
        countStock = selectNum - Number(detail.billDetail?.proNum);
      }
      const price =
        Number(detail.proPrice) /
        (selectedUnit?.unitNumPrice ? selectedUnit.unitNumPrice : 1);
      data[indexRow] = {
        ...dataRow,
        proId: detail.proId,
        proPrice: price,
        countStock: countStock,
      };
    });
    setBillDetailValues(data);
  }, [managementData.dataBillDetail]);

  const increment = (index: number, units: TUnit[], proPrice: number) => {
    const data = billDetailValues;
    const unit = units.find((u) => u.unitName === data[index].proUnit);
    data[index] = {
      ...data[index],
      proNum: String(Number(data[index].proNum) + 1),
      proPrice: unit ? proPrice / unit.unitNumPrice : proPrice,
    };
    setBillDetailValues(data);
  };

  const decrement = (index: number, units: TUnit[], proPrice: number) => {
    const data = billDetailValues;
    const unit = units.find((u) => u.unitName === data[index].proUnit);
    data[index] = {
      ...data[index],
      proNum: String(
        data[index].proNum !== "0" ? Number(data[index].proNum) - 1 : "0"
      ),
      proPrice: unit ? proPrice / unit.unitNumPrice : proPrice,
    };
    setBillDetailValues(data);
  };

  function changeUnitProduct(
    index: number,
    option: DefaultOptionType,
    units: TUnit[],
    proPrice: number
  ): void {
    const data = billDetailValues;
    const unit = units.find((u) => u.id === option.value);
    data[index] = {
      ...data[index],
      proUnit: option.label ? String(option.label) : "",
      proPrice: unit ? proPrice / unit.unitNumPrice : proPrice,
    };
    setBillDetailValues(data);
  }

  return (
    <div>
      {managementData.dataBillDetail.map((detail, indexRow) => (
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
                    detail.proImage
                      ? `http://sangthongsaraburi.com/images/products/${detail.proImage}`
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
                          {`จำนวน ${detail.billDetail?.proNum ?? ""} ${
                            detail.billDetail?.proUnit ?? ""
                          }`}
                        </div>
                      }
                    </Tag>
                    <Tag color="#f1870f">
                      {
                        <div className=" font-bold">
                          {`  ${formatNumberWithCommas(
                            +detail.proPrice
                          )} บาท /${billDetailValues[indexRow].proUnit}`}
                        </div>
                      }
                    </Tag>
                    <Tag color="#108ee9">
                      {
                        <div className="  font-bold">
                          {`${
                            billDetailValues[indexRow].proPrice
                              ? formatNumberWithCommas(
                                  Number(
                                    Number(billDetailValues[indexRow].proPrice)
                                  ) * Number(billDetailValues[indexRow].proNum)
                                )
                              : formatNumberWithCommas(+detail.proPriceTotal)
                          } บาท`}
                        </div>
                      }
                    </Tag>
                  </div>
                </div>
                <div className="  w-full flex ">
                  {billDetailValues &&
                    billDetailValues[indexRow]?.countStock !== undefined && (
                      <div className=" md:w-1/2">
                        {billDetailValues[indexRow].countStock === 0 && (
                          <Tag className="m-1 font-bold">-</Tag>
                        )}
                        {Number(billDetailValues[indexRow].countStock) < 0 && (
                          <Tag className="m-1 font-bold" color="#f50">
                            {`ขาด : ${-Number(
                              billDetailValues[indexRow].countStock
                            )}`}
                          </Tag>
                        )}
                        {Number(billDetailValues[indexRow].countStock) > 0 && (
                          <Tag className="m-1 font-bold" color="#108ee9">
                            {`เกิน : ${Number(
                              billDetailValues[indexRow].countStock
                            )}`}
                          </Tag>
                        )}
                      </div>
                    )}
                  <div className="md:w-1/2 flex">
                    <div className=" grid grid-cols-3 ">
                      <Button
                        onClick={() =>
                          decrement(
                            indexRow,
                            detail.units,
                            Number(detail.proPrice)
                          )
                        }
                        // size="small"
                        type="primary"
                        danger
                        ghost
                      >
                        -
                      </Button>
                      <div className="flex justify-center items-center ">
                        {billDetailValues[indexRow].proNum}
                      </div>
                      <Button
                        onClick={() =>
                          increment(
                            indexRow,
                            detail.units,
                            Number(detail.proPrice)
                          )
                        }
                        // size="small"
                        type="primary"
                        ghost
                      >
                        +
                      </Button>
                    </div>

                    <div className="flex  space-x-1">
                      <Select
                        // size="small"
                        placeholder={"Select Unit"}
                        value={billDetailValues[indexRow].proUnit}
                        onChange={(
                          value: string,
                          option: DefaultOptionType | DefaultOptionType[]
                        ) =>
                          changeUnitProduct(
                            indexRow,
                            option,
                            detail.units,
                            Number(detail.proPrice)
                          )
                        }
                        options={
                          detail.units
                            ? detail.units.map((item: TUnit) => ({
                                value: item.id,
                                label: item.unitName,
                              }))
                            : []
                        }
                      />
                      <Button
                        type="primary"
                        // size="small"
                        onClick={() => onConfirmBillDetail(indexRow)}
                      >{`ยืนยัน`}</Button>
                      {/* <Button type="default" size="small">{`แพ็ค`}</Button> */}
                    </div>
                  </div>
                  <div className=" flex justify-end mr-1"></div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
