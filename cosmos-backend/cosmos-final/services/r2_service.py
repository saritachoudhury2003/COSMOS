import os, boto3, uuid
from botocore.exceptions import ClientError
from config.settings import R2_ACCOUNT_ID, R2_ACCESS_KEY, R2_SECRET_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL
from werkzeug.utils import secure_filename


def _get_client():
    return boto3.client(
        "s3",
        endpoint_url=f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
        aws_access_key_id=R2_ACCESS_KEY,
        aws_secret_access_key=R2_SECRET_KEY,
        region_name="auto",
    )


class R2Service:

    @staticmethod
    def upload(file, user_id: str) -> tuple[str, str, int]:
        """
        Upload a file object to Cloudflare R2.
        Returns (object_key, public_url, file_size_bytes).
        """
        filename = secure_filename(file.filename)
        object_key = f"uploads/{user_id}/{uuid.uuid4()}_{filename}"

        # Read file bytes
        file_bytes = file.read()
        file_size = len(file_bytes)
        file.seek(0)

        client = _get_client()
        client.put_object(
            Bucket=R2_BUCKET_NAME,
            Key=object_key,
            Body=file_bytes,
            ContentType="text/csv",
        )

        # Build URL
        if R2_PUBLIC_URL:
            url = f"{R2_PUBLIC_URL.rstrip('/')}/{object_key}"
        else:
            url = f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com/{R2_BUCKET_NAME}/{object_key}"

        return object_key, url, file_size

    @staticmethod
    def get_signed_url(object_key: str, expires_in: int = 3600) -> str:
        """Generate a pre-signed URL for private bucket access."""
        client = _get_client()
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": R2_BUCKET_NAME, "Key": object_key},
            ExpiresIn=expires_in,
        )

    @staticmethod
    def download_to_memory(object_key: str) -> bytes:
        """Fetch file bytes from R2 for pandas processing."""
        client = _get_client()
        response = client.get_object(Bucket=R2_BUCKET_NAME, Key=object_key)
        return response["Body"].read()

    @staticmethod
    def delete(object_key: str):
        client = _get_client()
        client.delete_object(Bucket=R2_BUCKET_NAME, Key=object_key)
