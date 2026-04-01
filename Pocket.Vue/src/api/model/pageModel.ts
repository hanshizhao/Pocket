/** 通用分页信息（对应后端 PageOutput<T>） */
export interface PageInfo<T> {
  pageNumber: number;
  pageSize: number;
  totalItemCount: number;
  totalPageCount: number;
  items: T[];
}

/** 通用分页查询参数 */
export interface PageQuery {
  pageNumber: number;
  pageSize: number;
}
