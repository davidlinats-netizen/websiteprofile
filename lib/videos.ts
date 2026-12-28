export const categories = ["Promotional Ads", "Real Estate", "Repurposed Content", "Talking Head", "AI UGC"] as const;
export type Category = (typeof categories)[number];
export type PortfolioVideo = { id: string; title: string; description: string; category: Category; poster?: string; contentWarning?: string };
const parasiteContentWarning = "This video contains graphic close-up footage of parasites that some viewers may find disturbing or unsettling. Viewer discretion is advised.";
export const videos: PortfolioVideo[] = [
  { id: "_gAA1AWdWvI", title: "Botanical portrait promo", description: "Green leaves frame a monochrome portrait and the campaign headline.", category: "Promotional Ads" },
  { id: "CSyAbcsqM3Q", title: "Inside the music studio", description: "Wide rehearsal shots cut to close-ups of musicians playing together.", category: "Promotional Ads" },
  { id: "gr_U87pLH9Q", title: "Menswear styling demo", description: "A presenter shows how a black jacket changes a simple white outfit.", category: "Promotional Ads" },
  { id: "0JVjIK7EYg0", title: "A walk through the living space", description: "Follow the presenter from a bright hallway into the kitchen.", category: "Real Estate" },
  { id: "kr5bzVjSgzk", title: "Poolside property tour", description: "A price overlay pairs the pool view with a guided look inside.", category: "Real Estate" },

  { id: "onsN84mJ19o", title: "Room-to-room walkthrough", description: "The presenter leads the viewer through doorways and into the next room.", category: "Real Estate" },
  { id: "Te6uDAURpw8", title: "From bedroom to staircase", description: "A striped-shirt host guides the tour from a bedroom to an open staircase.", category: "Real Estate" },
  { id: "U26yEgl1RNk", title: "Interview with a cutaway", description: "A close-up of the speaker gives way to a detail shot at the waist.", category: "Repurposed Content" },
  { id: "0QXx_PiDYVw", title: "At the table", description: "A food close-up gives way to the speaker’s expression and hand gestures.", category: "Repurposed Content" },
  { id: "sCK_U_vcTwc", title: "Dinner conversation", description: "A dining scene cuts to a captioned interview close-up.", category: "Repurposed Content" },
  { id: "y-OUsCWfcEc", title: "Three perspectives", description: "Glasses, expressions and gestures distinguish three speakers in a short sequence.", category: "Repurposed Content" },
  { id: "chQ9u0oOuYw", title: "How bank loans work", description: "A bank graphic puts loan amounts alongside the presenter’s explanation.", category: "Talking Head" },
  { id: "xf1fL1_xJJM", title: "Where deposits go", description: "Bold captions highlight the dollar amounts in a banking example.", category: "Talking Head" },
  { id: "azH8dobash8", title: "Money and travel", description: "A passport and cash illustration cuts to a traveler with a shoulder bag.", category: "Talking Head" },
  { id: "F-JxaBFO5TQ", title: "Tiger Balm animated ad", description: "An animated desk-to-inside-the-shoulder story shows a tiny repair crew battling a muscle knot until Tiger Balm brings cooling relief.", category: "AI UGC", poster: "https://i.ytimg.com/vi/F-JxaBFO5TQ/frame0.jpg" },
  { id: "FgNmI94jV0c", title: "Neck massager UGC ad", description: "A creator eases shoulder tension at home, demos the heat controls up close, and closes on a sunlit product shot.", category: "AI UGC", poster: "https://i.ytimg.com/vi/FgNmI94jV0c/oar2.jpg" },
  { id: "a1OZ8eJdTI0", title: "From home to the store", description: "A presenter at home and a shopper in the aisle share the frame.", category: "AI UGC" },
  { id: "9DseglobOag", title: "A morning routine", description: "A bright orange mug links a close-up at home to a bathroom scene.", category: "AI UGC" },
  { id: "LUX7yAeNL3w", title: "Two presenters, one device", description: "Two presenters hold the same white device up to the camera.", category: "AI UGC" },
  { id: "Va5JbSMhQlg", title: "Device demo up close", description: "A hand turns the device toward the camera before the presenter points out its details.", category: "AI UGC", contentWarning: parasiteContentWarning },
];
export function findVideo(id: string) { return videos.find(video => video.id === id); }
export function validVideoIds(ids: string[]) { return [...new Set(ids)].filter(id => Boolean(findVideo(id))).slice(0, 3); }

export function getVideoContext({ title, description }: PortfolioVideo) {
  return { title, description };
}
