import { userList } from "./constant";

export default {
    "GET /api/users": () => userList,
    "POST /api/user": (body: {id: number}) =>
      userList.find((item) => item.id === Number(body.id)),
  }