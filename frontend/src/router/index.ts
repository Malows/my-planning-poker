import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "home",
      component: () => import("../pages/HomePage.vue"),
    },
    {
      path: "/create",
      name: "create",
      component: () => import("../pages/CreateGamePage.vue"),
    },
    {
      path: "/game/:inviteCode",
      name: "game",
      component: () => import("../pages/GamePage.vue"),
      props: true,
    },
  ],
});

export default router;
