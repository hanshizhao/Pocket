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
      {
        path: 'plan',
        name: 'ProductionPlan',
        component: () => import('@/pages/production/plan/index.vue'),
        meta: { title: '生产计划' },
      },
      {
        path: 'weighing',
        name: 'ProductionWeighing',
        component: () => import('@/pages/production/weighing/index.vue'),
        meta: { title: '称料管理' },
      },
      {
        path: 'weighing/detail/:id',
        name: 'ProductionWeighingDetail',
        component: () => import('@/pages/production/weighing/Detail.vue'),
        meta: { title: '称料详情' },
      },
      {
        path: 'weighing-task',
        name: 'ProductionWeighingTask',
        component: () => import('@/pages/production/weighing-task/index.vue'),
        meta: { title: '助剂称量' },
      },
    ],
  },
];
