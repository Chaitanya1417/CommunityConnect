export type NeedCategory = 'food' | 'blood' | 'volunteers' | 'other';

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  createdAt: string;
}

export type Need = {
  id?: string;
  author: {
    id: string;
    name: string;
    photoURL?: string;
  };
  title: string;
  description: string;
  category: NeedCategory;
  isEmergency: boolean;
  location: {
    address: string;
    lat: number;
    lng: number;
  };
  createdAt: any; // Can be a server timestamp, so using any for flexibility
  userId: string;
};

export type Chat = {
  id?: string;
  needId: string;
  needTitle: string;
  participantIds: { [key: string]: boolean };
  participantsInfo: {
    [key: string]: {
      name: string;
      photoURL?: string;
    }
  };
  createdAt: any;
  lastMessageTimestamp?: any;
  lastMessageText?: string;
}

export type Message = {
  id?: string;
  text: string;
  senderId: string;
  createdAt: any;
}

export type Notification = {
    id?: string;
    userId: string;
    message: string;
    link: string;
    isRead: boolean;
    createdAt: any;
}
