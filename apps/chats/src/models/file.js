/**
 * @file A file the person has opened (a recording played, a photo seen whole), as a data URL under
 * its message's id, so it is asked for once. Kept apart from the message: a conversation's rows are
 * read all the time and stay small.
 */
import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";

const file = defineModel("file", {
  chat: T.string({ required: true, index: true }),
  data: T.string({ required: true }),
});

export default file;
