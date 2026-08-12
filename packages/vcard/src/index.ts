/**
 * https://xmpp.org/extensions/xep-0153.html
 * https://xmpp.org/extensions/xep-0054.html
 */
import type { IqContext, XmppClient } from "@xmpp-ts/types";
import { EventEmitter } from "@xmpp/events";
import xml from "@xmpp/xml";
import type { Element as XmlElement } from "@xmpp/xml";

export default class VcardClient extends EventEmitter {
  static namespace = "vcard-temp";

  constructor(public client: XmppClient) {
    super();
    this.client.iqCallee.set(VcardClient.namespace, "vCard", (context) =>
      this.parseVCard(context as IqContext),
    );
  }

  async get(item: GetVCard = {}): Promise<VCard | undefined> {
    const { iqCaller } = this.client;
    const iqElement = await iqCaller.request(
      xml(
        "iq",
        { from: item.from, to: item.to, type: "get" },
        xml("vCard", { xmlns: VcardClient.namespace }),
      ),
    );
    if (iqElement.children.length === 0) return;
    const vCardElement = iqElement.getChild("vCard");
    if (!vCardElement) return;
    return this.parseVCardElement(vCardElement);
  }

  async set(item: SetVCard): Promise<void> {
    const { iqCaller } = this.client;
    const children: XmlElement[] = [];
    if (item.bday) children.push(xml("BDAY", {}, item.bday));
    if (item.fullName) children.push(xml("FN", {}, item.fullName));
    if (item.title) children.push(xml("TITLE", {}, item.title));
    if (item.role) children.push(xml("ROLE", {}, item.role));
    if (item.image) {
      children.push(xml("PHOTO", {}, xml("EXTVAL", {}, item.image)));
    }
    if (item.country || item.locality || typeof item.pincode !== "undefined") {
      const addressChildren: XmlElement[] = [];
      if (item.country) addressChildren.push(xml("CTRY", {}, item.country));
      if (item.locality) addressChildren.push(xml("LOCALITY", {}, item.locality));
      if (typeof item.pincode !== "undefined") {
        addressChildren.push(xml("PCODE", {}, item.pincode.toString()));
      }
      children.push(xml("ADR", {}, ...addressChildren, xml("HOME", {})));
    }
    if (item.number) {
      children.push(
        xml("TEL", {}, xml("HOME", {}), xml("VOICE", {}), xml("NUMBER", {}, item.number)),
      );
    }
    if (item.jabberId) children.push(xml("JABBERID", {}, item.jabberId));
    if (item.nickName) children.push(xml("NICKNAME", {}, item.nickName));
    if (item.email) children.push(xml("EMAIL", {}, item.email));
    await iqCaller.request(
      xml(
        "iq",
        { type: "set", from: item.from },
        xml("vCard", { xmlns: VcardClient.namespace }, ...children),
      ),
    );
  }

  on(event: "vcard", listener: (vcard: VCard, args: any[]) => void): this;
  on(event: string | symbol, listener: (...args: any[]) => void): this {
    return super.on(event, listener) as this;
  }

  removeListener(event: "vcard", listener: (vcard: VCard, args: any[]) => void): this;
  removeListener(event: string | symbol, listener: (...args: any[]) => void): this {
    return super.removeListener(event, listener);
  }

  parseVCard(context: IqContext): boolean {
    const vCardElement = context.element;
    if (vCardElement) this.emit("vcard", this.parseVCardElement(vCardElement));
    return true;
  }

  parseVCardElement(vCardElement: XmlElement): VCard {
    const address = vCardElement.getChild("ADR");
    return {
      profileImage: vCardElement.getChild("PHOTO")?.getChild("EXTVAL")?.text(),
      birthday: vCardElement.getChild("BDAY")?.text(),
      fullName: vCardElement.getChild("FN")?.text(),
      email: vCardElement.getChild("EMAIL")?.text(),
      locality: address?.getChild("LOCALITY")?.text(),
      country: address?.getChild("CTRY")?.text(),
      nickName: vCardElement.getChild("NICKNAME")?.text(),
      title: vCardElement.getChild("TITLE")?.text(),
      role: vCardElement.getChild("ROLE")?.text(),
      phoneNumber: vCardElement.getChild("TEL")?.getChild("NUMBER")?.text(),
      jabberID: vCardElement.getChild("JABBERID")?.text(),
      pincode: address?.getChild("PCODE")?.text(),
    };
  }
}

export interface SetVCard {
  from?: string;
  image?: string;
  bday?: string;
  nickName?: string;
  fullName?: string;
  country?: string;
  locality?: string;
  email?: string;
  jabberId?: string;
  number?: string;
  title?: string;
  role?: string;
  pincode?: number;
}

export interface GetVCard {
  from?: string;
  to?: string;
}

export interface VCard {
  profileImage?: string;
  birthday?: string;
  fullName?: string;
  email?: string;
  locality?: string;
  country?: string;
  nickName?: string;
  title?: string;
  role?: string;
  phoneNumber?: string;
  jabberID?: string;
  pincode?: string;
}
