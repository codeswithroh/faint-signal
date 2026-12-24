import type { AnchorHTMLAttributes, MouseEvent } from "react";
import type { View } from "../route.ts";
import { goTo, pathOf } from "../route.ts";

interface ViewLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: View;
}

export const ViewLink = ({ to, onClick, ...rest }: ViewLinkProps) => {
  const follow = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onClick?.(event);
    goTo(to);
  };
  return <a href={pathOf(to)} onClick={follow} {...rest} />;
};
