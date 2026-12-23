import { tr } from "@/app/lib/pif/i18n";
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
import {
  TBillDetailFormData,
  TBillDetailMobile,
  TdataBillWithDrawDetail,
  TmanagementDataDetail,
  TUnit,
} from "../../../commons";
import { CheckCircleFilled, CloseCircleFilled } from "@ant-design/icons";
import { DefaultOptionType } from "antd/es/select";
import { formatNumberWithCommas } from "@/utils";

type Props = {
  managementData: TmanagementDataDetail;
  setBillDetailValues: (value: any) => void;
  billDetailValues: TBillDetailFormData[];
  onConfirmBillDetail: (bwddId: string, detail: TBillDetailMobile) => void;
  onConfirmNoBillDetail: (bwddId: string) => void;
  onChangePage: (pagination?: { page: number; pageSize: number }) => void;
  tabType: "COMPLETE" | "INCOMPLETE" | "TOTAL";
  pageType: "ALL" | "PAGE";
  setPageType: (type: "ALL" | "PAGE") => void;
};
export const BillDetailList: React.FC<Props> = ({
  managementData,
  setBillDetailValues,
  billDetailValues,
  onConfirmBillDetail,
  onConfirmNoBillDetail,
  onChangePage,
  tabType,
  pageType,
  setPageType,
}) => {
  const increment = (bwddId: string) => {
    const data = billDetailValues;
    const index = billDetailValues.findIndex((data) => data.bwddId === bwddId);
    data[index] = {
      ...data[index],
      proNum: String(Number(data[index].proNum) + 1),
    };
    setBillDetailValues(data);
  };

  const decrement = (bwddId: string) => {
    const data = billDetailValues;
    const index = billDetailValues.findIndex((data) => data.bwddId === bwddId);
    data[index] = {
      ...data[index],
      proNum: String(
        data[index].proNum !== "0" ? Number(data[index].proNum) - 1 : "0"
      ),
    };
    setBillDetailValues(data);
  };
  const changeProNumber = (bwddId: string, value: number) => {
    const data = billDetailValues;
    const index = billDetailValues.findIndex((data) => data.bwddId === bwddId);
    data[index] = {
      ...data[index],
      proNum: String(value > 0 ? value : 0),
    };
    setBillDetailValues(data);
  };

  function changeUnitProduct(bwddId: string, option?: DefaultOptionType): void {
    const data = billDetailValues;
    const index = billDetailValues.findIndex((data) => data.bwddId === bwddId);
    data[index] = {
      ...data[index],
      proUnit: option?.label ? String(option.label) : "",
    };
    setBillDetailValues(data);
  }

  return (
    <div className="  pt-5">
      <div className="flex px-2 pb-2">
        <Button
          className={pageType === "ALL" ? "hidden" : ""}
          // size="small"
          onClick={() => {
            setPageType("ALL");
            onChangePage();
          }}
        >{tr("รายการทั้งหมด")}</Button>
        <Button
          className={pageType === "PAGE" ? "hidden" : ""}
          // size="small"
          onClick={() => {
            setPageType("PAGE");
            onChangePage({ page: 1, pageSize: 50 });
          }}
        >{tr("รายการแต่ละหน้า")}</Button>
        <Pagination
          className={pageType !== "PAGE" ? "hidden" : ""}
          defaultCurrent={1}
          total={managementData.dataBillWithDrawDetaillAllCount}
          onChange={(page, pageSize) => onChangePage({ page, pageSize })}
          showSizeChanger={false}
          pageSize={managementData.pagination?.pageSize}
          current={managementData.pagination?.current}
        />
      </div>

      {managementData.dataBillDetail
        .filter((data) =>
          tabType === "TOTAL"
            ? true
            : tabType === "COMPLETE"
            ? data.status === "COMPLETE"
            : data.status !== "COMPLETE"
        )
        .sort((a, b) => {
          if (a.shelfId === null) return 1;
          if (b.shelfId === null) return -1;
          const shelfCompare = b?.shelfId
            ? a?.shelfId?.localeCompare(b?.shelfId) ?? -1
            : -1;
          if (shelfCompare !== 0) return shelfCompare;
          return a.id - b.id;
        })
        .sort(
          (a, b) =>
            (a.status === "COMPLETE" ? 1 : 0) -
            (b.status === "COMPLETE" ? 1 : 0)
        )
        .map((detail, indexRow) => {
          const withDrawDetail = billDetailValues.find(
            (wd) => wd.bwddId === detail.bwddId
          );
          return (
            withDrawDetail && (
              <Card
                styles={{ body: { padding: 5 } }}
                key={indexRow}
                style={{
                  backgroundColor:
                    detail.status === "COMPLETE" ? "#A7D477" : "",
                }}
              >
                <div className="  w-full">
                  <div className="flex ">
                    <div className=" w-1/12 mr-2 flex items-center justify-center ">
                      <div className="w-full items-center justify-center   sm:block  ">
                        <div className=" font-bold text-lg ">
                          {managementData.pagination
                            ? managementData.pagination?.current &&
                              managementData.pagination?.pageSize &&
                              (managementData.pagination?.current - 1) *
                                managementData.pagination?.pageSize +
                                indexRow +
                                1
                            : indexRow + 1}
                          {". "}
                        </div>
                        <div className=" text-center justify-center ">
                          <Image
                            width={"50px"}
                            height={"50px"}
                            src={
                              detail.proImage
                                ? `/api/images/products/${detail.proImage}`
                                : `error`
                            }
                            fallback="data:image/png;base64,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"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="w-11/12 text-xs">
                      <div className="mb-2 font-bold text-md underline">
                        {`${detail.proNo}: ${detail.proName}`}
                      </div>
                      <div className="flex justify-between">
                        <div>
                          <Tag>{` ${
                            detail.shelfId ? detail.shelfId : ""
                          }`}</Tag>
                          <Tag>{`stock : ${
                            detail.stock
                              ? formatNumberWithCommas(detail.stock)
                              : formatNumberWithCommas(0)
                          }`}</Tag>
                        </div>
                        <div>
                          <Tag color="#f10f68">
                            <div>
                              {` ${detail.billDetail?.proNum ?? ""} ${
                                detail.billDetail?.proUnit ?? ""
                              }`}
                            </div>
                          </Tag>

                          <Tag color="#0f68f1">
                            <div className="font-bold">
                              {detail?.billUnitDetail &&
                                detail.billUnitDetail
                                  .filter(
                                    (unitDetail) => Number(unitDetail.num) > 0
                                  )
                                  .map((unitDetail, index) => (
                                    <Tag
                                      key={`unit-${index}`}
                                      color={
                                        unitDetail.unit === "ลัง"
                                          ? "#F10F0F"
                                          : "#0f68f1"
                                      }
                                    >
                                      <div className="font-bold">{tr("จำนวน {0} {1}", unitDetail.num, unitDetail.unit)}</div>
                                    </Tag>
                                  ))}
                            </div>
                          </Tag>
                        </div>
                        <div></div>
                      </div>
                      <div className=" flex justify-center">
                        <div>
                          <Button
                            type="primary"
                            danger
                            onClick={() =>
                              onConfirmNoBillDetail(withDrawDetail?.bwddId)
                            }
                          >{tr("ไม่มี")}</Button>
                        </div>
                        <div className=" grid grid-cols-3 ">
                          <Button
                            onClick={() => decrement(withDrawDetail.bwddId)}
                            type="primary"
                            danger
                            ghost
                          >
                            -
                          </Button>
                          <div className="flex justify-center items-center">
                            <InputNumber
                              min={0}
                              onChange={(value) => {
                                value &&
                                  changeProNumber(withDrawDetail.bwddId, value);
                              }}
                              value={
                                withDrawDetail?.proNum
                                  ? Number(withDrawDetail.proNum)
                                  : 0
                              }
                            />
                          </div>
                          <Button
                            onClick={() => increment(withDrawDetail.bwddId)}
                            type="primary"
                            ghost
                          >
                            +
                          </Button>
                        </div>

                        <div className="flex justify-start items-center">
                          <Select
                            placeholder={tr("เลือกหน่วย")}
                            value={withDrawDetail?.proUnit}
                            onChange={(
                              value: string,
                              option?: DefaultOptionType
                            ) =>
                              changeUnitProduct(
                                withDrawDetail?.bwddId,
                                option
                                // detail.proUnits
                                // Number(detail.proPrice)
                              )
                            }
                            options={
                              detail?.proUnits
                                ? detail.proUnits.map((item: TUnit) => ({
                                    value: item.id,
                                    label: item.unitName,
                                  }))
                                : []
                            }
                          />
                          {/* <Button type="default" size="small">{`แพ็ค`}</Button> */}
                        </div>
                        <div className=" flex justify-end mr-1">
                          <Button
                            type="primary"
                            onClick={() =>
                              onConfirmBillDetail(
                                withDrawDetail?.bwddId,
                                detail
                              )
                            }
                          >{tr("ยืนยัน")}</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            )
          );
        })}
    </div>
  );
};
