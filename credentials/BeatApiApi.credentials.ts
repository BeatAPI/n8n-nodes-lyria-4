import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class BeatApiApi implements ICredentialType {
  name = 'beatApiApi';
  displayName = 'BeatAPI API';
  documentationUrl = 'https://beatapi.io/dashboard/apikeys';

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description: 'Bearer API key from https://beatapi.io/dashboard/apikeys',
    },
    {
      displayName: 'Gateway Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://api.beatapi.io',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/v1/usage',
      method: 'GET',
    },
  };
}
