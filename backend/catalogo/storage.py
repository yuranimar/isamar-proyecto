import posixpath
from uuid import uuid4

from django.core.exceptions import SuspiciousFileOperation
from storages.backends.s3 import S3Storage


class SupabaseS3Storage(S3Storage):
    """Give every upload a unique key without probing Supabase with HeadObject."""

    def get_available_name(self, name, max_length=None):
        directory, filename = posixpath.split(name)
        stem, extension = posixpath.splitext(filename)
        suffix = f"_{uuid4().hex[:12]}"

        if max_length is not None:
            directory_length = len(directory) + (1 if directory else 0)
            available_stem_length = max_length - directory_length - len(extension) - len(suffix)
            if available_stem_length < 1:
                raise SuspiciousFileOperation(
                    f"El nombre del archivo es demasiado largo: {name!r}"
                )
            stem = stem[:available_stem_length]

        unique_filename = f"{stem}{suffix}{extension}"
        return posixpath.join(directory, unique_filename) if directory else unique_filename
