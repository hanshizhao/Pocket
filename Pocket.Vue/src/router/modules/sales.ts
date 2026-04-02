import Layout from '@/layouts/index.vue';

export default [
  {
    path: '/sales',
    component: Layout,
    redirect: '/sales/offer',
    name: 'sales',
    meta: {
      title: '销售管理',
      icon: 'chart-bar',
      orderNo: 3,
    },
    children: [
      {
        path: 'offer',
        name: 'SalesOffer',
        component: () => import('@/pages/sales/offer/index.vue'),
        meta: { title: '报价管理' },
      },
      {
        path: 'offer/create',
        name: 'SalesOfferCreate',
        component: () => import('@/pages/sales/offer/Create.vue'),
        meta: { title: '新建报价' },
      },
      {
        path: 'offer/detail/:id',
        name: 'SalesOfferDetail',
        component: () => import('@/pages/sales/offer/Detail.vue'),
        meta: { title: '报价详情' },
      },
      {
        path: 'contract',
        name: 'SalesContract',
        component: () => import('@/pages/sales/contract/index.vue'),
        meta: { title: '合同管理' },
      },
      {
        path: 'contract/create',
        name: 'SalesContractCreate',
        component: () => import('@/pages/sales/contract/Create.vue'),
        meta: { title: '新建合同' },
      },
      {
        path: 'contract/edit/:id',
        name: 'SalesContractEdit',
        component: () => import('@/pages/sales/contract/Create.vue'),
        meta: { title: '编辑合同' },
      },
      {
        path: 'contract/detail/:id',
        name: 'SalesContractDetail',
        component: () => import('@/pages/sales/contract/Detail.vue'),
        meta: { title: '合同详情' },
      },
    ],
  },
];
