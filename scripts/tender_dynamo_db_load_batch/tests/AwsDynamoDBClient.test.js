const { AwsDynamoDBClient } = require('../src/libs/AwsDynamoDBClient');

const TABLE = 'pn-PaperChannelTender';

const putRequest = (id) => ({ PutRequest: { Item: { id: { S: id } } } });

describe('AwsDynamoDBClient.retryableBatchWriteItems', () => {
  let client;
  let send;

  beforeEach(() => {
    client = new AwsDynamoDBClient(
      { accessKeyId: 'test', secretAccessKey: 'test' },
      true
    );
    send = jest.spyOn(client._dynamoClient, 'send');
    // Skip the exponential backoff waits
    jest.spyOn(global, 'setTimeout').mockImplementation((fn) => fn());
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('does not retry when every item is processed', async () => {
    send.mockResolvedValueOnce({ UnprocessedItems: {} });

    await client.retryableBatchWriteItems(TABLE, [putRequest('a')]);

    expect(send).toHaveBeenCalledTimes(1);
  });

  test('retries only the unprocessed items of the table', async () => {
    const unprocessed = [putRequest('b')];
    const finalResponse = { UnprocessedItems: {} };
    send
      .mockResolvedValueOnce({ UnprocessedItems: { [TABLE]: unprocessed } })
      .mockResolvedValueOnce(finalResponse);

    const response = await client.retryableBatchWriteItems(TABLE, [
      putRequest('a'),
      ...unprocessed,
    ]);

    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1][0].input.RequestItems).toEqual({
      [TABLE]: unprocessed,
    });
    expect(response).toBe(finalResponse);
  });

  test('throws when items stay unprocessed beyond the retry limit', async () => {
    send.mockResolvedValue({ UnprocessedItems: { [TABLE]: [putRequest('a')] } });

    await expect(
      client.retryableBatchWriteItems(TABLE, [putRequest('a')])
    ).rejects.toThrow('Retry count limit exceeded');

    // first attempt + 8 retries
    expect(send).toHaveBeenCalledTimes(9);
  });
});
