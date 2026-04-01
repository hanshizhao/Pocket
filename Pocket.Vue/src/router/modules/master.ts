import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/master',
    component: Layout,
    redirect: '/master/material',
    name: 'master',
    meta: {
      title: '主数据',
      icon: 'server',
      orderNo: 2,
    },
    children: [
      {
        path: 'material',
        name: 'MasterMaterial',
        component: () => import('@/pages/master/material/index.vue'),
        meta: { title: '物料管理' },
      },
      {
        path: 'equipment',
        name: 'MasterEquipment',
        component: () => import('@/pages/master/equipment/index.vue'),
        meta: { title: '机台管理' },
      },
      {
        path: 'process',
        name: 'MasterProcess',
        component: () => import('@/pages/master/process/index.vue'),
        meta: { title: '工艺管理' },
      },
    ],
  },
];
