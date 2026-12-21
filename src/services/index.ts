import { demo } from "../portal";
import { mockApi } from "./mock/client";
import { firebaseApi } from "./firebase";

export const api = demo ? mockApi : firebaseApi;
export { observe, observeRole } from "./firebase/listeners";
