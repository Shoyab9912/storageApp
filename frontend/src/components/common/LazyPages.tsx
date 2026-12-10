import { lazy, Suspense } from "react";
import {
  BillingFallback,
  PageFallback,
  PublicShareFallback,
} from "@/components/common/RouteFallbacks";
import {
  loadAdminPage,
  loadBillingPage,
  loadBinPage,
  loadPublicSharePage,
  loadSharedPage,
} from "@/lib/routePreload";

const SharedPage = lazy(loadSharedPage);
const BinPage = lazy(loadBinPage);
const BillingPage = lazy(loadBillingPage);
const AdminPage = lazy(loadAdminPage);
const PublicSharePage = lazy(loadPublicSharePage);

export function LazySharedPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <SharedPage />
    </Suspense>
  );
}

export function LazyBinPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <BinPage />
    </Suspense>
  );
}
export function LazyBillingPage() {
  return (
    <Suspense fallback={<BillingFallback />}>
      <BillingPage />
    </Suspense>
  );
}

export function LazyAdminPage() {
  return (
    <Suspense fallback={<PageFallback />}>
      <AdminPage />
    </Suspense>
  );
}

export function LazyPublicSharePage() {
  return (
    <Suspense fallback={<PublicShareFallback />}>
      <PublicSharePage />
    </Suspense>
  );
}
