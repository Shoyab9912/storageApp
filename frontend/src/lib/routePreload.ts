
export const loadSharedPage = () =>
  import("@/pages/shared/SharedPage").then((m) => ({
    default: m.SharedPage,
  }));

export const loadBinPage = () =>
  import("@/pages/bin/BinPage").then((m) => ({
    default: m.BinPage,
  }));

export const loadBillingPage = () =>
  import("@/pages/billing/BillingPage").then((m) => ({
    default: m.BillingPage,
  }));

export const loadAdminPage = () =>
  import("@/pages/admin/AdminPage").then((m) => ({
    default: m.AdminPage,
  }));

export const loadPublicSharePage = () =>
  import("@/pages/shared/PublicSharePage").then((m) => ({
    default: m.PublicSharePage,
  }));


export const preloadSharedPage = () => {
  void loadSharedPage();
};

export const preloadBinPage = () => {
  void loadBinPage();
};

export const preloadBillingPage = () => {
  void loadBillingPage();
};