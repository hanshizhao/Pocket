/** 角色信息 */
export interface RoleInfo {
  id: number;
  name: string;
  code: string;
  description: string;
  createdTime: string;
}

/** 角色新增/编辑表单 */
export interface RoleForm {
  id?: number | null;
  name: string;
  code: string;
  description?: string;
}
