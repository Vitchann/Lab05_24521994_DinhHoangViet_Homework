import Pusher from 'pusher';
import { env } from '../config/env.js';

let client;
export function getPusher() {
  client ||= new Pusher(env.pusher);
  return client;
}
