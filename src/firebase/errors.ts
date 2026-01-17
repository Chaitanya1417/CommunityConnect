export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  requestResourceData?: any;
};

export class FirestorePermissionError extends Error {
  public readonly context: SecurityRuleContext;
  constructor(context: SecurityRuleContext) {
    const { path, operation, requestResourceData } = context;
    const requestDataString = requestResourceData ? ` with data: ${JSON.stringify(requestResourceData, null, 2)}` : '';
    super(
      `Firestore Security Rules denied the following request:\n` +
      `  - Operation: ${operation.toUpperCase()}\n` +
      `  - Path: ${path}\n` +
      `  - Request Data: ${requestDataString || 'N/A'}`
    );
    this.name = 'FirestorePermissionError';
    this.context = context;
  }
}
