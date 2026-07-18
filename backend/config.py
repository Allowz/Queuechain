from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./queuechain.db"
    REDIS_URL: str = "redis://localhost:6379/0"
    MONAD_RPC_URL: str = "https://testnet-rpc.monad.xyz"
    CONTRACT_ADDRESS: str = "0x0000000000000000000000000000000000000000"
    PRIVATE_KEY: str = ""
    CORS_ORIGINS: str = "http://localhost:3000"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
