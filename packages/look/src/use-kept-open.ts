import { useEffect, useState } from "react";

const KEY = "assistant-open";

export const useKeptOpen = () => {
  const [open, setOpen] = useState(() => sessionStorage.getItem(KEY) === "yes");
  useEffect(() => sessionStorage.setItem(KEY, open ? "yes" : "no"), [open]);
  return [open, setOpen] as const;
};
