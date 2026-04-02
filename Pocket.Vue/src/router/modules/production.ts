import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/production',
    component: Layout,
    redirect: '/production/formula',
    name: 'production',
    meta: {
      title: '生产管理',
      icon: 'precise-monitor',
      orderNo: 4,
    },
    children: [
      {
        path: 'formula',
        name: 'ProductionFormula',
        component: () => import('@/pages/production/formula/index.vue'),
        meta: { title: '处方管理' },
      },
      {
        path: 'formula/create',
        name: 'ProductionFormulaCreate',
        component: () => import('@/pages/production/formula/Create.vue'),
        meta: { title: '新建处方' },
      },
      {
        path: 'formula/edit/:id',
        name: 'ProductionFormulaEdit',
        component: () => import('@/pages/production/formula/Create.vue'),
        meta: { title: '编辑处方' },
      },
      {
        path: 'formula/detail/:id',
        name: 'ProductionFormulaDetail',
        component: () => import('@/pages/production/formula/Detail.vue'),
        meta: { title: '处方详情' },
      },
    ],
  },
];
