import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/quality',
    component: Layout,
    redirect: '/quality/warehouse',
    name: 'quality',
    meta: {
      title: '质量成本',
      icon: 'chart-bar',
      orderNo: 5,
    },
    children: [
      {
        path: 'warehouse',
        name: 'QualityWarehouse',
        component: () => import('@/pages/quality/warehouse/index.vue'),
        meta: { title: '质检入库' },
      },
      {
        path: 'consumption',
        name: 'QualityConsumption',
        component: () => import('@/pages/quality/consumption/index.vue'),
        meta: { title: '消耗统计' },
      },
      {
        path: 'dashboard',
        name: 'QualityDashboard',
        component: () => import('@/pages/quality/dashboard/index.vue'),
        meta: { title: '数据报表' },
      },
    ],
  },
];
