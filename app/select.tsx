import type { ComponentPropsWithoutRef } from "react";
import { FiChevronDown } from "react-icons/fi";

type Props = ComponentPropsWithoutRef<"select"> & { wrapperClassName?: string };

export default function Select({ wrapperClassName = "", ...props }: Props) {
  return (
    <span className={("select-field " + wrapperClassName).trim()}>
      <select {...props} />
      <FiChevronDown size={16} aria-hidden="true" />
    </span>
  );
}
