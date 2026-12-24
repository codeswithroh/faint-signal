import type { PartnerId } from "@faint-signal/core";
import type { Icon } from "@phosphor-icons/react";
import { DropHalfBottomIcon, GraduationCapIcon, PillIcon, StethoscopeIcon } from "@phosphor-icons/react";

export const PARTNER_ICON: Record<PartnerId, Icon> = {
  water: DropHalfBottomIcon,
  pharmacy: PillIcon,
  school: GraduationCapIcon,
  clinic: StethoscopeIcon,
};
