import config from "@/config";
import axios from "axios";

export const axiosUser= axios.create({
    baseURL:config.backendUserUrl,
    headers:{"Content-Type" : "application/json"}
})