// The games canvas: Games, the place to find, install and play games, drawn as three concepts to
// choose from (the hub, the console, the feed) and the API carlOS's own games get. Each concept is
// its own file; common.mjs holds the games, their art and the pieces every board shares.
import { B } from "./common.mjs";
import hub from "./hub.mjs";
import console_ from "./console.mjs";
import feed from "./feed.mjs";
import api from "./api.mjs";

export default (tokensCss) => {
  const b = B(tokensCss);
  return {
    title: "carlOS · games (concepts)",
    bands: [hub(b), console_(b), feed(b), api(b)],
  };
};
