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
    ],
  },
];
