import { Routes } from "@angular/router";
import { Home } from "./pages/home/home";
import { NotFound } from "./pages/not-found/not-found";
import { Dev } from "./pages/dev/dev";
import { devGuard } from "./guards/dev-guard";

const routeConfig: Routes = [
  {
    path: '',
    component: Home,
    title: 'Inari',
  },
  {
    path: 'dev',
    component: Dev,
    title: 'Inari - Dev Page',
    canActivate: [devGuard]
  },
  {
    path: '**',
    component: NotFound,
    title: 'Inari - Not Found'
  }
];

export default routeConfig;