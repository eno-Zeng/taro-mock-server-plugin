export default {
  "GET /api/route": () => "route-get",
  "POST /api/route": () => "route-post",
  "PUT /api/route": () => "route-put",
  "DELETE /api/route": () => "route-delete",
  "PATCH /api/route": () => "route-patch",
  // GET 请求 query 参数
  "GET /api/list": (query: { page: number, size: number }) => ({ page: Number(query.page), size: Number(query.size) }),
  // POST 请求 body 参数
  "POST /api/create": (body: any) => ({ ...body }),
  // 异步请求
  "POST /api/async": async (body: any) => {
    await new Promise((resolve) => setTimeout(resolve));
    return { ...body };
  },
  // 错误请求
  "POST /api/error": () => {
    throw new Error("error");
  },
}