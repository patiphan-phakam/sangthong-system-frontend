"use client";
import {
  Button,
  Card,
  // Col,
  // Form,
  // Row,
  Spin,
  TablePaginationConfig,
  // message,
  Typography,
  // Space,
  Modal,
  Tabs,
} from "antd";
import React, { ChangeEvent, useEffect, useState } from "react";
import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import { useForm } from "antd/es/form/Form";
import BillServices from "../../services/bill.service";
import { TmanagementDataDetail } from "../../common";
import { useParams } from "next/navigation";
import { BillDetailTable } from "./components/bill-detail-table";
import { BillDetailFilter } from "./components/bill-detail-filter";
// import { ExclamationCircleOutlined } from "@ant-design/icons";
// import { formatDateTimeTh } from "@/utils";

const { Title, Text } = Typography;

export default function PageDetail() {
  const useAxiosAuth = UseAxiosAuth();
  const billServices = BillServices(useAxiosAuth);
  const params = useParams<{
    billid: string;
  }>();
  const [formFilter] = useForm();
  const [modal, contextHolder] = Modal.useModal();
  const [value, setValue] = useState<number>(1);
  const [tabType, setTabType] = useState<"COMPLETE" | undefined>(undefined);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [managementData, setManagementData] = useState<TmanagementDataDetail>({
    pagination: {
      total: 0,
      current: 1,
      pageSize: 100,
    },
    params: { billId: params.billid },
    loading: true,
    dataBillWithDrawDetail: [],
    dataBillWithDrawDetailCount: 0,
    dataBill: null,
    dataBillWithdraw: null,
    dataBillDetail: [],
  });

  useEffect(() => {
    if (managementData.loading) featchData();
  }, [managementData.loading]);

  const featchData = async () => {
    const skip =
      (Number(managementData.pagination.current) - 1) *
      Number(managementData.pagination.pageSize);
    const take = Number(managementData.pagination.pageSize);
    const checkFristBillWithDraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    const resBill = await billServices.findBillById(params.billid);
    if (!checkFristBillWithDraw) {
      await billServices.updateBill(params.billid, {
        billWithdrawStatus: "NEW",
      });
      await billServices.createBillWithdraw({
        billId: params.billid,
        status: "NEW",
      });
      await billServices.createManyBillWithdrawDetail(params.billid);
      await billServices.createBillLog({
        billId: params.billid,
        action: "CREATE",
        cusId: resBill.cusId,
        storeName: resBill.storeName,
        detail: "เบิคบิล",
      });
    }

    const billDetails = await billServices.findBillDetailDetailMobile({
      billId: params.billid,
      search: undefined,
      status: tabType,
    });
    const resBillWithdraw = await billServices.findWithdrawByBillId(
      params.billid
    );
    setManagementData({
      ...managementData,
      dataBill: resBill,
      dataBillWithdraw: resBillWithdraw || null,
      loading: false,
      dataBillDetail: billDetails.data,
    });
  };

  const onChangePagination = (pagination: TablePaginationConfig) => {
    setManagementData({
      ...managementData,
      pagination: { ...pagination },
      loading: true,
    });
  };

  async function confrimSearch(
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    setSearch(event.target.value);
    const resbBillDetiil = await billServices.findBillDetailDetailMobile({
      billId: params.billid,
      search: event.target.value,
      status: tabType,
    });

    if (resbBillDetiil) {
      setManagementData({
        ...managementData,
        dataBillDetail: resbBillDetiil.data,
      });
    } else {
      setManagementData({
        ...managementData,
        dataBillDetail: [],
      });
    }
  }

  async function changeTab(activeKey: string): Promise<void> {
    if (activeKey === "actived") {
      setTabType("COMPLETE");
      const resbBillDetiil = await billServices.findBillDetailDetailMobile({
        billId: params.billid,
        search: search,
        status: "COMPLETE",
      });
      if (resbBillDetiil) {
        setManagementData({
          ...managementData,
          dataBillDetail: resbBillDetiil.data,
        });
      } else {
        setManagementData({
          ...managementData,
          dataBillDetail: [],
        });
      }
    } else {
      setTabType(undefined);
      const resbBillDetiil = await billServices.findBillDetailDetailMobile({
        billId: params.billid,
        search: search,
        status: undefined,
      });
      console.log(resbBillDetiil);
      if (resbBillDetiil) {
        setManagementData({
          ...managementData,
          dataBillDetail: resbBillDetiil.data,
        });
      } else {
        setManagementData({
          ...managementData,
          dataBillDetail: [],
        });
      }
    }
  }

  return (
    <Spin spinning={managementData.loading} size="large">
      <Card>
        <div className="sticky top-0 bg-white z-10">
          <div className="w-full flex justify-center mb-3">
            <div className="text-xl font-bold text-center">
              {managementData.dataBill?.billId} /
              {managementData.dataBill?.storeName}
            </div>
          </div>

          <BillDetailFilter
            formFilter={formFilter}
            managementData={managementData}
            setManagementData={setManagementData}
            confrimSearch={confrimSearch}
          />
          <div className="flex flex-wrap justify-between items-center mt-4 gap-3">
            {/* <div>
              <Button className="border-none" type="primary" size="small">
                {`All ${managementData.dataBill?.billDetail?.length}`}
              </Button>
            </div>
            <div>
              <Button
                className="border-none"
                type="primary"
                size="small"
                danger
              >
                {`Actived`}
              </Button>
            </div> */}
            <Tabs
              className="flex-1 min-w-[200px]"
              onChange={changeTab}
              items={[
                {
                  key: "all",
                  label: (
                    <div className="text-green-500">{`รายการทั้งหมด ${managementData.dataBill?.billDetail?.length} รายการ`}</div>
                  ),
                },
                {
                  key: "actived",
                  label: (
                    <div className="text-red-500">{`ดำเนินการแล้ว ${managementData.dataBill?.billDetail?.length} รายการ`}</div>
                  ),
                },
              ]}
            />
            <div>รวม {managementData.dataBill?.totalPrice} บาท</div>
            <div className="flex-1 text-left ">
              <Button type="primary" size="small">
                Save
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-4 ">
          <BillDetailTable
            managementData={managementData}
            onChangePagination={onChangePagination}
            setValue={setValue}
            value={value}
          />
        </div>
      </Card>
      {contextHolder}
    </Spin>
  );
}
