

import UseAxiosAuth from "@/app/lib/axios/hooks/userAxiosAuth";
import BillServices from "../app/page/bill-mobile/services/bill.service";

const useAxiosAuth = UseAxiosAuth();
const billServices = BillServices(useAxiosAuth);

export async function playAudio(text: string) {
    try {
      const resAudio = await billServices.voiceText(text);
      const audioUrl = URL.createObjectURL(resAudio);
      const audio = new Audio(audioUrl);
      await new Promise((resolve, reject) => {
        audio.onended = resolve;
        audio.onerror = reject;
        audio.play();
      });
    } catch (error) {
      console.error("Error playing audio:", error);
    }
  }