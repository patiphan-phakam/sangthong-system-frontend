import BillServices from "../services/bill.service";

export const playAudio = async (text: string, useAxiosAuth: any) => {
  const billServices = BillServices(useAxiosAuth);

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
};
