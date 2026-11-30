import { jest } from '@jest/globals';

type MockFunction = (...args: never[]) => Promise<unknown> | string | undefined;

export type TestMock = jest.Mock<MockFunction> & {
  mockResolvedValue(value: unknown): TestMock;
  mockResolvedValueOnce(value: unknown): TestMock;
  mockRejectedValue(value: unknown): TestMock;
  mockRejectedValueOnce(value: unknown): TestMock;
  mockReturnValue(value: unknown): TestMock;
};

export const createMock = (): TestMock => jest.fn<MockFunction>() as TestMock;
