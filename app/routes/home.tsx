import { useLoaderData } from "react-router";

import type { Route } from "./+types/home";
import Header from "~/components/header/header";
import Carousel from "~/components/carousel";

import { config } from "~/config";

export function loader() {
  return { app: config.app };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    { title: loaderData.app.projectName },
    { name: "description", content: "Welcome to my page!" },
  ];
}

export default function Home() {
  const { app } = useLoaderData<typeof loader>();

  return (
    <>
      <Header 
        projectName={app.projectName}
        links={app.links}
      />
      <Carousel count={6} />
    </>
  );
}
