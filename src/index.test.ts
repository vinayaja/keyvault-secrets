import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { getInput, setFailed, setSecret, exportVariable } from "@actions/core";
import { SecretClient } from "@azure/keyvault-secrets";
import { run } from "./index";

jest.mock("@actions/core", () => ({
  getInput: jest.fn(),
  setFailed: jest.fn(),
  setSecret: jest.fn(),
  exportVariable: jest.fn(),
}));

jest.mock("@azure/identity", () => ({
  DefaultAzureCredential: jest.fn(),
}));

jest.mock("@azure/keyvault-secrets", () => ({
  SecretClient: jest.fn(),
}));

describe("run", () => {
  let client: {
    listPropertiesOfSecrets: jest.Mock;
    getSecret: jest.MockedFunction<(name: string) => Promise<{ value: string }>>;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    client = {
      listPropertiesOfSecrets: jest.fn(),
      getSecret: jest.fn<(name: string) => Promise<{ value: string }>>(),
    };
    (SecretClient as unknown as jest.Mock).mockImplementation(() => client);
  });

  function setInputs(values: Record<string, string>) {
    (getInput as jest.MockedFunction<typeof getInput>).mockImplementation(
      (name: string) => values[name] ?? "",
    );
  }

  it("exports selected secrets", async () => {
    setInputs({
      "keyvault-name": "example-vault",
      "secret-names": "FIRST, SECOND, FIRST",
    });
    client.getSecret.mockImplementation(async (name: string) => ({ value: `${name}-value` }));

    await run();

    expect(client.getSecret).toHaveBeenCalledTimes(2);
    expect(setSecret).toHaveBeenCalledWith("FIRST-value");
    expect(exportVariable).toHaveBeenCalledWith("FIRST", "FIRST-value");
    expect(exportVariable).toHaveBeenCalledWith("SECOND", "SECOND-value");
    expect(setFailed).not.toHaveBeenCalled();
  });

  it("fails clearly when keyvault-name is missing", async () => {
    setInputs({});

    await run();

    expect(setFailed).toHaveBeenCalledWith("keyvault-name is required");
  });

  it("exports enabled secrets matching a pattern", async () => {
    setInputs({
      "keyvault-name": "example-vault",
      "secreat-name-pattern": "API",
    });
    client.listPropertiesOfSecrets.mockImplementation(async function* () {
      yield { name: "API-KEY", enabled: true };
      yield { name: "DB-PASSWORD", enabled: true };
      yield { name: "API-DISABLED", enabled: false };
    });
    client.getSecret.mockResolvedValue({ value: "secret-value" });

    await run();

    expect(client.getSecret).toHaveBeenCalledTimes(1);
    expect(client.getSecret).toHaveBeenCalledWith("API-KEY");
    expect(exportVariable).toHaveBeenCalledWith("API-KEY", "secret-value");
  });
});
