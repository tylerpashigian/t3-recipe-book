"use client";

import { type ReactNode, useEffect, useState } from "react";

const WithNavBar = ({
  children,
  classes = "",
}: {
  children: ReactNode;
  classes?: string;
}) => {
  const [navHeight, setNavHeight] = useState(57);

  useEffect(() => {
    const navBar = document.querySelector("header");
    if (navBar) {
      setNavHeight(navBar.offsetHeight);
    }
  }, []);

  return (
    <div
      className={`absolute top-0 min-h-[100svh] w-full justify-center ${classes}`}
      style={{
        paddingTop: `calc(${navHeight}px + env(safe-area-inset-top))`,
      }}
    >
      {children}
    </div>
  );
};

export default WithNavBar;
