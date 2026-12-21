import { ISkewerModel, MongoModel, SchemaType } from '../utils/mongoModel';

// A browser that turned on phone notifications, as its PushManager handed it over.
export interface IPushSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  // Shown in Settings so the user can tell devices apart, e.g. "Android phone".
  device: string;
}

export const PushSubscriptionSchema: SchemaType = {
  endpoint: { type: String, required: true },
  keys: { type: Object, required: true },
  device: { type: String, required: false },
};

export interface IPushSubscriptionModel extends IPushSubscription, ISkewerModel {}

export const PushSubscriptionDBModel = () =>
  new MongoModel<IPushSubscriptionModel>('push_subscriptions', PushSubscriptionSchema);
