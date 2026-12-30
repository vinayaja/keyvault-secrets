import { getInput, setFailed, setSecret, exportVariable} from "@actions/core";
import { DefaultAzureCredential } from "@azure/identity";
import { SecretClient } from "@azure/keyvault-secrets";

export async function run() {
    const keyvaultName = getInput("keyvault-name").trim();
    const secretNames = getInput("secret-names").trim();
    const secretNamePattern = getInput("secreat-name-pattern").trim();

    try{
        if (!keyvaultName) {
            throw new Error("keyvault-name is required");
        }

        const credential = new DefaultAzureCredential();
        const url = `https://${keyvaultName}.vault.azure.net`;

        const client = new SecretClient(url, credential);
        
        if (!secretNames && !secretNamePattern)
        {
        console.log(`Getting all secrets from ${keyvaultName}`);
        for await (const secretProperties of client.listPropertiesOfSecrets()) {
            if (secretProperties.enabled) {
              const secret = await client.getSecret(secretProperties.name);
              const secretValue = secret.value ?? '';
              setSecret(secretValue);
              exportVariable(secretProperties.name,secretValue);
            }
          }
        };

        if(secretNamePattern)
        {
            console.log(`Getting all secrets from ${keyvaultName} for pattern ${secretNamePattern}`);
            for await (const secretProperties of client.listPropertiesOfSecrets()) {
                if (secretProperties.enabled) {
                    if(secretProperties.name.includes(secretNamePattern))
                    {
                        const secret = await client.getSecret(secretProperties.name);
                        const secretValue = secret.value ?? '';
                        setSecret(secretValue);
                        exportVariable(secretProperties.name,secretValue);            
                    }
                }
            }
        };

        if(secretNames)
        {
            const allSecretName = [...new Set(secretNames.split(',').map(name => name.trim()).filter(Boolean))];
            
            for(const secretName of allSecretName)
            {
                console.log(`Getting secret from ${keyvaultName} for name ${secretName}`);
                const secret = await client.getSecret(secretName);
                const secretValue = secret.value ?? '';
                setSecret(secretValue);
                exportVariable(secretName,secretValue);
            };
            
        };  

    }catch(error){
        setFailed((error as Error)?.message ?? "Unknown error");
    }
    
}

if(!process.env.JEST_WORKER_ID){
    run();
}